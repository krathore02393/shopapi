import pytest

from .conftest import auth

pytestmark = pytest.mark.django_db


def test_seller_dashboard_requires_seller(api, customer):
    auth(api, customer)
    assert api.get("/api/seller/dashboard/").status_code == 403


def test_seller_dashboard_reports_own_sales(api, seller, customer, product):
    # Customer buys 2 of the seller's product.
    auth(api, customer)
    api.post(
        "/api/cart/items/",
        {"product_id": product.id, "quantity": 2},
        format="json",
    )
    session_id = api.post("/api/payments/create-session/").data["session_id"]
    api.post("/api/payments/confirm/", {"session_id": session_id}, format="json")

    # Seller checks their dashboard.
    seller_api = auth(type(api)(), seller)
    resp = seller_api.get("/api/seller/dashboard/")
    assert resp.status_code == 200
    data = resp.data
    assert data["revenue"] == 20.0  # 2 * 10.00
    assert data["units_sold"] == 2
    assert data["order_count"] == 1
    assert data["products"]["total"] == 1
    assert len(data["top_products"]) == 1
    assert data["top_products"][0]["name"] == "Test Widget"


def test_dashboard_isolated_between_sellers(api, seller, other_seller, customer, product):
    auth(api, customer)
    api.post("/api/cart/items/", {"product_id": product.id, "quantity": 1}, format="json")
    session_id = api.post("/api/payments/create-session/").data["session_id"]
    api.post("/api/payments/confirm/", {"session_id": session_id}, format="json")

    # A different seller (who sold nothing) sees zero revenue.
    other_api = auth(type(api)(), other_seller)
    resp = other_api.get("/api/seller/dashboard/")
    assert resp.data["revenue"] == 0
    assert resp.data["order_count"] == 0


def test_product_exposes_avg_rating(api, customer, product):
    # Buy, then review, then check the product's aggregated rating.
    auth(api, customer)
    api.post("/api/cart/items/", {"product_id": product.id, "quantity": 1}, format="json")
    session_id = api.post("/api/payments/create-session/").data["session_id"]
    api.post("/api/payments/confirm/", {"session_id": session_id}, format="json")
    api.post(
        f"/api/products/{product.slug}/reviews/",
        {"rating": 4, "comment": "good"},
        format="json",
    )

    resp = api.get(f"/api/products/{product.slug}/")
    assert resp.data["avg_rating"] == 4.0
    assert resp.data["review_count"] == 1
