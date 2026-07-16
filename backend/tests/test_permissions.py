import pytest

from catalog.models import Product

from .conftest import auth

pytestmark = pytest.mark.django_db


def test_customer_cannot_create_product(api, customer, category):
    auth(api, customer)
    resp = api.post(
        "/api/products/",
        {"name": "Hack", "price": "5.00", "stock": 1, "category": category.id},
        format="json",
    )
    assert resp.status_code == 403


def test_seller_can_create_product(api, seller, category):
    auth(api, seller)
    resp = api.post(
        "/api/products/",
        {"name": "Legit", "price": "5.00", "stock": 3, "category": category.id},
        format="json",
    )
    assert resp.status_code == 201
    assert Product.objects.get(name="Legit").seller == seller


def test_seller_cannot_edit_another_sellers_product(api, other_seller, product):
    auth(api, other_seller)
    resp = api.patch(
        f"/api/products/{product.slug}/", {"price": "1.00"}, format="json"
    )
    assert resp.status_code in (403, 404)
    product.refresh_from_db()
    assert str(product.price) == "10.00"


def test_owner_seller_can_edit_own_product(api, seller, product):
    auth(api, seller)
    resp = api.patch(
        f"/api/products/{product.slug}/", {"price": "12.50"}, format="json"
    )
    assert resp.status_code == 200
    product.refresh_from_db()
    assert str(product.price) == "12.50"


def test_anyone_can_browse_products(api, product):
    resp = api.get("/api/products/")
    assert resp.status_code == 200
    assert resp.data["count"] == 1
