import pytest

from orders.models import Order

from .conftest import auth

pytestmark = pytest.mark.django_db


def _add_to_cart(api, product_id, qty):
    return api.post(
        "/api/cart/items/",
        {"product_id": product_id, "quantity": qty},
        format="json",
    )


def test_checkout_creates_order_and_decrements_stock(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 2)

    resp = api.post("/api/orders/checkout/")
    assert resp.status_code == 201
    assert resp.data["status"] == "paid"
    assert resp.data["total"] == "20.00"  # 2 * 10.00

    product.refresh_from_db()
    assert product.stock == 3  # was 5


def test_checkout_with_insufficient_stock_is_rejected(api, customer, product):
    auth(api, customer)
    # Cart validation caps quantity to stock, so force an oversell by editing DB.
    _add_to_cart(api, product.id, 5)
    product.stock = 1
    product.save()

    resp = api.post("/api/orders/checkout/")
    assert resp.status_code == 400
    # No order must be created, and stock stays put (transaction rolled back).
    assert Order.objects.count() == 0
    product.refresh_from_db()
    assert product.stock == 1


def test_empty_cart_cannot_checkout(api, customer):
    auth(api, customer)
    resp = api.post("/api/orders/checkout/")
    assert resp.status_code == 400


def test_order_snapshots_price_at_purchase_time(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 1)
    api.post("/api/orders/checkout/")

    # Seller later raises the price; historical order must be unaffected.
    product.price = "999.00"
    product.save()

    order = Order.objects.first()
    item = order.items.first()
    assert str(item.unit_price) == "10.00"
    assert str(order.total) == "10.00"
    assert item.product_name == "Test Widget"


def test_checkout_clears_the_cart(api, customer, product):
    auth(api, customer)
    _add_to_cart(api, product.id, 1)
    api.post("/api/orders/checkout/")
    cart = api.get("/api/cart/").data
    assert cart["items"] == []
