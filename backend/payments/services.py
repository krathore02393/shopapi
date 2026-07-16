"""Payment orchestration for Razorpay and Stripe, with a zero-config mock fallback.

The active provider is chosen in settings by whichever API keys are present
(``PAYMENT_PROVIDER``). All three share one contract:

- ``create_session`` builds a checkout session from the customer's cart and
  records a pending ``Payment``. It returns a provider-tagged dict the frontend
  uses to launch the right UI (Razorpay modal, Stripe hosted page, or the in-app
  mock card form).
- ``confirm`` verifies the payment actually succeeded, then — and only then —
  turns the cart into a real ``Order`` via the atomic ``orders.checkout``
  service. No order exists until payment is verified, and stock is decremented
  in that same transactional path. Confirmation is idempotent per session.
"""
import uuid
from decimal import Decimal

from django.conf import settings
from rest_framework.exceptions import ValidationError

from orders.models import Cart
from orders.services import checkout as create_order_from_cart

from .models import Payment


def _cart_or_400(user) -> Cart:
    cart, _ = Cart.objects.get_or_create(customer=user)
    if not cart.items.exists():
        raise ValidationError("Your cart is empty.")
    return cart


# ---------------------------------------------------------------------------
# create_session
# ---------------------------------------------------------------------------
def create_session(user) -> dict:
    """Create a checkout session for the user's cart. Returns a dict for the API."""
    cart = _cart_or_400(user)
    amount: Decimal = cart.total
    provider = settings.PAYMENT_PROVIDER

    if provider == "razorpay":
        return _create_razorpay(user, amount)
    if provider == "stripe":
        return _create_stripe(user, cart, amount)
    return _create_mock(user, amount)


def _create_mock(user, amount: Decimal) -> dict:
    session_id = f"mock_{uuid.uuid4().hex}"
    Payment.objects.create(
        customer=user,
        session_id=session_id,
        provider=Payment.Provider.MOCK,
        amount=amount,
    )
    return {
        "provider": "mock",
        "mock": True,
        "session_id": session_id,
        "url": f"{settings.FRONTEND_URL}/checkout/mock?session_id={session_id}",
        "amount": str(amount),
    }


def _create_razorpay(user, amount: Decimal) -> dict:
    import razorpay

    client = razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )
    try:
        rp_order = client.order.create(
            {
                # Razorpay expects the amount in the smallest currency unit (paise).
                "amount": int(amount * 100),
                "currency": settings.RAZORPAY_CURRENCY,
                "receipt": f"user_{user.id}_{uuid.uuid4().hex[:12]}",
                "notes": {"user_id": str(user.id)},
            }
        )
    except Exception as exc:  # razorpay raises various error types
        raise ValidationError(f"Payment provider error: {exc}") from exc

    Payment.objects.create(
        customer=user,
        session_id=rp_order["id"],
        provider=Payment.Provider.RAZORPAY,
        amount=amount,
    )
    # The frontend opens the Razorpay Checkout modal with these values.
    return {
        "provider": "razorpay",
        "mock": False,
        "session_id": rp_order["id"],
        "order_id": rp_order["id"],
        "key_id": settings.RAZORPAY_KEY_ID,
        "amount": str(amount),
        "amount_paise": rp_order["amount"],
        "currency": settings.RAZORPAY_CURRENCY,
        "customer_name": user.username,
        "customer_email": user.email,
    }


def _create_stripe(user, cart, amount: Decimal) -> dict:
    import stripe

    stripe.api_key = settings.STRIPE_SECRET_KEY
    line_items = [
        {
            "price_data": {
                "currency": settings.STRIPE_CURRENCY,
                "product_data": {"name": item.product.name},
                "unit_amount": int(item.product.price * 100),
            },
            "quantity": item.quantity,
        }
        for item in cart.items.select_related("product")
    ]
    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            customer_email=user.email or None,
            success_url=(
                f"{settings.FRONTEND_URL}/checkout/success"
                "?session_id={CHECKOUT_SESSION_ID}"
            ),
            cancel_url=f"{settings.FRONTEND_URL}/cart",
            client_reference_id=str(user.id),
            metadata={"user_id": str(user.id)},
        )
    except stripe.StripeError as exc:
        raise ValidationError(
            f"Payment provider error: {exc.user_message or str(exc)}"
        ) from exc

    Payment.objects.create(
        customer=user,
        session_id=session.id,
        provider=Payment.Provider.STRIPE,
        amount=amount,
    )
    return {
        "provider": "stripe",
        "mock": False,
        "session_id": session.id,
        "url": session.url,
        "amount": str(amount),
    }


# ---------------------------------------------------------------------------
# confirm
# ---------------------------------------------------------------------------
def confirm(user, session_id: str, extra: dict | None = None):
    """Verify payment and create the order. Idempotent per session.

    ``extra`` carries provider-specific proof of payment — for Razorpay the
    ``razorpay_payment_id`` and ``razorpay_signature`` returned by the checkout
    modal. Returns the created (or existing) Order.
    """
    extra = extra or {}
    try:
        payment = Payment.objects.select_related("order").get(
            session_id=session_id, customer=user
        )
    except Payment.DoesNotExist as exc:
        raise ValidationError("Unknown payment session.") from exc

    # Idempotency: if this session already produced an order, just return it.
    if payment.order_id:
        return payment.order

    if payment.provider == Payment.Provider.RAZORPAY:
        _verify_razorpay(payment, session_id, extra)
    elif payment.provider == Payment.Provider.STRIPE:
        _verify_stripe(payment, session_id)
    # Mock provider trusts the in-app flow — nothing to verify.

    # Payment is verified. Build the order now.
    cart = _cart_or_400(user)
    order = create_order_from_cart(cart)

    payment.order = order
    payment.status = Payment.Status.PAID
    payment.save(update_fields=["order", "status"])

    # Send the confirmation email (async with a broker, inline without one).
    from notifications.tasks import send_order_confirmation_email

    send_order_confirmation_email.delay(order.id)
    return order


def _verify_razorpay(payment, order_id: str, extra: dict) -> None:
    import razorpay

    payment_id = extra.get("razorpay_payment_id")
    signature = extra.get("razorpay_signature")
    if not (payment_id and signature):
        raise ValidationError("Missing Razorpay payment confirmation.")

    client = razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )
    try:
        # Verifies the HMAC signature: proves the callback really came from
        # Razorpay and wasn't forged by the client.
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            }
        )
    except razorpay.errors.SignatureVerificationError as exc:
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=["status"])
        raise ValidationError("Payment signature verification failed.") from exc


def _verify_stripe(payment, session_id: str) -> None:
    import stripe

    stripe.api_key = settings.STRIPE_SECRET_KEY
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as exc:
        raise ValidationError(
            f"Could not verify payment: {exc.user_message or str(exc)}"
        ) from exc
    if session.payment_status != "paid":
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=["status"])
        raise ValidationError("Payment was not completed.")
