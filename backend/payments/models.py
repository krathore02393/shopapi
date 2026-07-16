from django.conf import settings
from django.db import models


class Payment(models.Model):
    """A record of one payment attempt.

    Persisting this (rather than trusting the client) gives us idempotency:
    a checkout session maps to exactly one order, so a shopper refreshing the
    success page or Stripe retrying a webhook cannot create duplicate orders.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"

    class Provider(models.TextChoices):
        STRIPE = "stripe", "Stripe"
        RAZORPAY = "razorpay", "Razorpay"
        MOCK = "mock", "Mock"

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="payments",
    )
    session_id = models.CharField(max_length=255, unique=True)
    provider = models.CharField(
        max_length=10, choices=Provider.choices, default=Provider.STRIPE
    )
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    order = models.OneToOneField(
        "orders.Order",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"Payment<{self.session_id} {self.status}>"
