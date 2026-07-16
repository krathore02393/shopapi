import pytest

from wishlist.models import WishlistItem

from .conftest import auth

pytestmark = pytest.mark.django_db


def test_add_to_wishlist(api, customer, product):
    auth(api, customer)
    resp = api.post(
        "/api/wishlist/", {"product_id": product.id}, format="json"
    )
    assert resp.status_code == 201
    assert WishlistItem.objects.filter(customer=customer, product=product).exists()


def test_add_is_idempotent(api, customer, product):
    auth(api, customer)
    api.post("/api/wishlist/", {"product_id": product.id}, format="json")
    api.post("/api/wishlist/", {"product_id": product.id}, format="json")
    assert WishlistItem.objects.filter(customer=customer).count() == 1


def test_toggle_adds_then_removes(api, customer, product):
    auth(api, customer)
    r1 = api.post("/api/wishlist/toggle/", {"product_id": product.id}, format="json")
    assert r1.data["wishlisted"] is True
    r2 = api.post("/api/wishlist/toggle/", {"product_id": product.id}, format="json")
    assert r2.data["wishlisted"] is False
    assert WishlistItem.objects.filter(customer=customer).count() == 0


def test_wishlist_is_per_user(api, customer, other_customer, product):
    auth(api, customer)
    api.post("/api/wishlist/", {"product_id": product.id}, format="json")

    api2 = auth(type(api)(), other_customer)
    resp = api2.get("/api/wishlist/")
    assert resp.data["count"] == 0  # other user sees an empty wishlist


def test_seller_cannot_use_wishlist(api, seller, product):
    auth(api, seller)
    resp = api.post("/api/wishlist/", {"product_id": product.id}, format="json")
    assert resp.status_code == 403
