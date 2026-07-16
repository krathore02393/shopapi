import pytest

from orders.models import Review

from .conftest import auth

pytestmark = pytest.mark.django_db


def _buy(api, product):
    api.post(
        "/api/cart/items/",
        {"product_id": product.id, "quantity": 1},
        format="json",
    )
    return api.post("/api/orders/checkout/")


def test_cannot_review_without_purchase(api, customer, product):
    auth(api, customer)
    resp = api.post(
        f"/api/products/{product.slug}/reviews/",
        {"rating": 5, "comment": "Great!"},
        format="json",
    )
    assert resp.status_code == 403
    assert Review.objects.count() == 0


def test_verified_purchaser_can_review(api, customer, product):
    auth(api, customer)
    _buy(api, product)
    resp = api.post(
        f"/api/products/{product.slug}/reviews/",
        {"rating": 4, "comment": "Solid."},
        format="json",
    )
    assert resp.status_code == 201
    assert Review.objects.count() == 1


def test_cannot_review_same_product_twice(api, customer, product):
    auth(api, customer)
    _buy(api, product)
    api.post(
        f"/api/products/{product.slug}/reviews/",
        {"rating": 4},
        format="json",
    )
    resp = api.post(
        f"/api/products/{product.slug}/reviews/",
        {"rating": 1},
        format="json",
    )
    assert resp.status_code == 400
    assert Review.objects.count() == 1


def test_reviews_are_publicly_readable(api, product):
    resp = api.get(f"/api/products/{product.slug}/reviews/")
    assert resp.status_code == 200
