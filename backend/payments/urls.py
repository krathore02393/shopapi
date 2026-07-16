from django.urls import path

from .views import ConfirmView, CreateSessionView, StripeWebhookView, config

urlpatterns = [
    path("payments/config/", config, name="payment-config"),
    path(
        "payments/create-session/",
        CreateSessionView.as_view(),
        name="payment-create-session",
    ),
    path("payments/confirm/", ConfirmView.as_view(), name="payment-confirm"),
    path("payments/webhook/", StripeWebhookView.as_view(), name="payment-webhook"),
]
