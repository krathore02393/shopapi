"""Celery tasks for transactional email.

Each task takes only primitive IDs (never ORM objects) so it serializes cleanly
over the broker. In eager mode (no broker) they simply run inline.
"""
from celery import shared_task
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .email import send_html_email

User = get_user_model()


@shared_task
def send_welcome_email(user_id: int) -> str:
    user = User.objects.get(pk=user_id)
    send_html_email(
        subject="Welcome to ShopAPI 🛍",
        to_email=user.email,
        template="welcome",
        context={"user": user, "frontend_url": settings.FRONTEND_URL},
    )
    return f"welcome->{user.email}"


@shared_task
def send_order_confirmation_email(order_id: int) -> str:
    from orders.models import Order

    order = Order.objects.select_related("customer").prefetch_related("items").get(
        pk=order_id
    )
    send_html_email(
        subject=f"Your ShopAPI order #{order.id} is confirmed ✅",
        to_email=order.customer.email,
        template="order_confirmation",
        context={"order": order, "frontend_url": settings.FRONTEND_URL},
    )
    return f"order_confirmation->{order.customer.email}"


@shared_task
def send_password_reset_email(user_id: int) -> str:
    user = User.objects.get(pk=user_id)
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    reset_url = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
    send_html_email(
        subject="Reset your ShopAPI password",
        to_email=user.email,
        template="password_reset",
        context={"user": user, "reset_url": reset_url},
    )
    return f"password_reset->{user.email}"
