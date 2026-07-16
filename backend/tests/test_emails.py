import pytest

from .conftest import auth

pytestmark = pytest.mark.django_db


def test_welcome_email_sent_on_register(api, mailoutbox):
    resp = api.post(
        "/api/auth/register/",
        {
            "username": "emailer",
            "email": "emailer@x.com",
            "password": "SuperSecret123!",
            "role": "customer",
        },
        format="json",
    )
    assert resp.status_code == 201
    # Celery runs eagerly in tests, so the email is sent inline.
    assert len(mailoutbox) == 1
    assert "Welcome" in mailoutbox[0].subject
    assert mailoutbox[0].to == ["emailer@x.com"]


def test_order_confirmation_email_sent_on_payment(api, customer, product, mailoutbox):
    auth(api, customer)
    api.post(
        "/api/cart/items/",
        {"product_id": product.id, "quantity": 1},
        format="json",
    )
    session_id = api.post("/api/payments/create-session/").data["session_id"]
    api.post("/api/payments/confirm/", {"session_id": session_id}, format="json")

    subjects = [m.subject for m in mailoutbox]
    assert any("order" in s.lower() and "confirmed" in s.lower() for s in subjects)


def test_password_reset_flow(api, customer, mailoutbox):
    # Request a reset — email is sent, response never reveals if the email exists.
    resp = api.post(
        "/api/auth/password/reset/", {"email": customer.email}, format="json"
    )
    assert resp.status_code == 200
    assert len(mailoutbox) == 1

    # Extract uid + token from the reset link in the email body.
    body = mailoutbox[0].body
    import re

    match = re.search(r"uid=([^&]+)&token=([^\s\"']+)", body)
    assert match, "reset link not found in email"
    uid, token = match.group(1), match.group(2)

    resp = api.post(
        "/api/auth/password/reset/confirm/",
        {"uid": uid, "token": token, "new_password": "BrandNewPass123!"},
        format="json",
    )
    assert resp.status_code == 200

    # The new password now works.
    login = api.post(
        "/api/auth/login/",
        {"username": customer.username, "password": "BrandNewPass123!"},
        format="json",
    )
    assert login.status_code == 200


def test_password_reset_unknown_email_still_200(api, mailoutbox):
    resp = api.post(
        "/api/auth/password/reset/", {"email": "nobody@nowhere.com"}, format="json"
    )
    assert resp.status_code == 200
    assert len(mailoutbox) == 0  # no user, no email — but same response
