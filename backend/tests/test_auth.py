import pytest

from accounts.models import User

pytestmark = pytest.mark.django_db


def test_register_creates_customer(api):
    resp = api.post(
        "/api/auth/register/",
        {
            "username": "newbie",
            "email": "newbie@x.com",
            "password": "SuperSecret123!",
            "role": "customer",
        },
        format="json",
    )
    assert resp.status_code == 201
    user = User.objects.get(username="newbie")
    assert user.role == User.Role.CUSTOMER
    # Password must be hashed, never stored in plain text.
    assert user.password != "SuperSecret123!"


def test_cannot_self_register_as_admin(api):
    resp = api.post(
        "/api/auth/register/",
        {
            "username": "sneaky",
            "email": "sneaky@x.com",
            "password": "SuperSecret123!",
            "role": "admin",
        },
        format="json",
    )
    assert resp.status_code == 400


def test_login_returns_jwt_and_user(api, customer):
    resp = api.post(
        "/api/auth/login/",
        {"username": "cust", "password": "Pass1234!"},
        format="json",
    )
    assert resp.status_code == 200
    assert "access" in resp.data and "refresh" in resp.data
    assert resp.data["user"]["role"] == "customer"


def test_me_requires_authentication(api):
    assert api.get("/api/auth/me/").status_code == 401
