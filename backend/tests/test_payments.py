import pytest

from orders.models import Order
from payments.models import Payment

from .conftest import auth

pytestmark = pytest.mark.django_db


def _add_to_cart(api, product_id, qty=1):
    return api.post(
        "/api/cart/items/",
        {"product_id": product_id, "quantity": qty},
        format="json",
    )


def test_config_reports_mock_mode(api):
    # Tests run without gateway keys, so the API advertises mock mode.
    resp = api.get("/api/payments/config/")
    assert resp.status_code == 200
    assert resp.data["mock"] is True
    assert resp.data["provider"] == "mock"


def test_razorpay_confirm_requires_signature(api, customer, product):
    """A Razorpay payment cannot be confirmed without a valid signature —
    this is the anti-forgery guarantee. Missing signature → rejected, no order."""
    from payments.models import Payment

    auth(api, customer)
    _add_to_cart(api, product.id, 1)
    payment = Payment.objects.create(
        customer=customer,
        session_id="order_testfake123",
        provider=Payment.Provider.RAZORPAY,
        amount="10.00",
    )
    resp = api.post(
        "/api/payments/confirm/",
        {"session_id": payment.session_id},  # no razorpay_payment_id / signature
        format="json",
    )
    assert resp.status_code == 400
    payment.refresh_from_db()
    assert payment.order_id is None


def test_create_session_from_cart(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 2)
    resp = api.post("/api/payments/create-session/")
    assert resp.status_code == 201
    assert resp.data["mock"] is True
    assert resp.data["amount"] == "20.00"
    assert Payment.objects.filter(session_id=resp.data["session_id"]).exists()


def test_create_session_empty_cart_rejected(api, customer):
    auth(api, customer)
    resp = api.post("/api/payments/create-session/")
    assert resp.status_code == 400


def test_confirm_creates_order_and_marks_paid(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 1)
    session_id = api.post("/api/payments/create-session/").data["session_id"]

    resp = api.post(
        "/api/payments/confirm/", {"session_id": session_id}, format="json"
    )
    assert resp.status_code == 201
    assert resp.data["status"] == "paid"

    payment = Payment.objects.get(session_id=session_id)
    assert payment.status == Payment.Status.PAID
    assert payment.order_id == resp.data["id"]
    # Stock was decremented via the shared atomic checkout service.
    product.refresh_from_db()
    assert product.stock == 4


def test_confirm_is_idempotent(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 1)
    session_id = api.post("/api/payments/create-session/").data["session_id"]

    first = api.post(
        "/api/payments/confirm/", {"session_id": session_id}, format="json"
    )
    second = api.post(
        "/api/payments/confirm/", {"session_id": session_id}, format="json"
    )
    # Same order returned, and only ONE order created total.
    assert first.data["id"] == second.data["id"]
    assert Order.objects.count() == 1


def test_confirm_unknown_session_rejected(api, customer):
    auth(api, customer)
    resp = api.post(
        "/api/payments/confirm/", {"session_id": "does-not-exist"}, format="json"
    )
    assert resp.status_code == 400


def test_seller_cannot_start_payment(api, seller, product):
    # Only customers have carts / checkout.
    auth(api, seller)
    resp = api.post("/api/payments/create-session/")
    assert resp.status_code == 403
