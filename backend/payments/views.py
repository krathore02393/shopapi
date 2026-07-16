from django.conf import settings
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCustomer
from orders.serializers import OrderSerializer

from . import services
from .serializers import (
    ConfigSerializer,
    ConfirmRequestSerializer,
    CreateSessionResponseSerializer,
)


@extend_schema(tags=["payments"], responses=ConfigSerializer)
@api_view(["GET"])
@permission_classes([AllowAny])
def config(request):
    """Public payment config so the frontend knows the provider + public keys."""
    return Response(
        {
            "provider": settings.PAYMENT_PROVIDER,
            "mock": settings.PAYMENTS_MOCK_MODE,
            "publishable_key": settings.STRIPE_PUBLISHABLE_KEY,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID,
        }
    )


@extend_schema(tags=["payments"], responses=CreateSessionResponseSerializer)
class CreateSessionView(APIView):
    """Start a checkout: build a payment session from the customer's cart."""

    permission_classes = [IsCustomer]

    def post(self, request):
        data = services.create_session(request.user)
        return Response(data, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=["payments"],
    request=ConfirmRequestSerializer,
    responses=OrderSerializer,
)
class ConfirmView(APIView):
    """Confirm a paid session and create the order (idempotent)."""

    permission_classes = [IsCustomer]

    def post(self, request):
        serializer = ConfirmRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        order = services.confirm(
            request.user,
            data["session_id"],
            extra={
                "razorpay_payment_id": data.get("razorpay_payment_id"),
                "razorpay_signature": data.get("razorpay_signature"),
            },
        )
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@extend_schema(tags=["payments"], request=None, responses=None)
class StripeWebhookView(APIView):
    """Receive Stripe webhook events (live mode).

    Kept simple: verifies the signature and acknowledges. Order creation is
    handled on the success redirect via ConfirmView, so this is a safety net /
    audit hook and a demonstration of correct webhook signature verification.
    """

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def post(self, request):
        if settings.PAYMENTS_MOCK_MODE or not settings.STRIPE_WEBHOOK_SECRET:
            return Response({"detail": "Webhooks disabled."}, status=200)

        import stripe

        payload = request.body
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
        try:
            stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
        except (ValueError, stripe.error.SignatureVerificationError):
            return Response({"detail": "Invalid signature."}, status=400)

        return Response({"received": True}, status=200)
