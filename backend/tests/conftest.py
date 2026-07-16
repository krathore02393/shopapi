import pytest
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Product


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def customer(db):
    return User.objects.create_user(
        username="cust", email="cust@x.com", password="Pass1234!", role=User.Role.CUSTOMER
    )


@pytest.fixture
def other_customer(db):
    return User.objects.create_user(
        username="cust2", email="cust2@x.com", password="Pass1234!", role=User.Role.CUSTOMER
    )


@pytest.fixture
def seller(db):
    return User.objects.create_user(
        username="sell", email="sell@x.com", password="Pass1234!", role=User.Role.SELLER
    )


@pytest.fixture
def other_seller(db):
    return User.objects.create_user(
        username="sell2", email="sell2@x.com", password="Pass1234!", role=User.Role.SELLER
    )


@pytest.fixture
def category(db):
    return Category.objects.create(name="Electronics")


@pytest.fixture
def product(db, seller, category):
    return Product.objects.create(
        seller=seller,
        category=category,
        name="Test Widget",
        price="10.00",
        stock=5,
    )


def auth(api, user):
    """Authenticate an APIClient as the given user via JWT."""
    resp = api.post(
        "/api/auth/login/",
        {"username": user.username, "password": "Pass1234!"},
        format="json",
    )
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")
    return api
