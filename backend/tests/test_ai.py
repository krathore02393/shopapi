import pytest

from ai.tools import execute_tool
from catalog.models import Category, Product

pytestmark = pytest.mark.django_db


@pytest.fixture
def catalog(seller):
    electronics = Category.objects.create(name="Electronics")
    books = Category.objects.create(name="Books")
    Product.objects.create(
        seller=seller, category=electronics, name="Wireless Headphones",
        description="Noise cancelling", price="199.00", stock=5,
    )
    Product.objects.create(
        seller=seller, category=electronics, name="USB Cable",
        description="Charging cable", price="9.00", stock=0,
    )
    Product.objects.create(
        seller=seller, category=books, name="Django in Depth",
        description="A programming book", price="39.00", stock=10,
    )


def test_config_reports_disabled_without_key(api):
    resp = api.get("/api/ai/config/")
    assert resp.status_code == 200
    assert resp.data["enabled"] is False


def test_assistant_returns_503_without_key(api):
    resp = api.post(
        "/api/ai/assistant/", {"message": "hello"}, format="json"
    )
    assert resp.status_code == 503


def test_generate_description_requires_seller(api, customer):
    from .conftest import auth

    auth(api, customer)
    resp = api.post(
        "/api/ai/generate-description/", {"name": "Widget"}, format="json"
    )
    assert resp.status_code == 403  # blocked before ever touching the API


# --- Tool executors run against the real DB, no API key needed ---------------


def test_search_tool_finds_products(catalog):
    text, products = execute_tool("search_products", {"query": "headphones"})
    assert len(products) == 1
    assert products[0]["name"] == "Wireless Headphones"


def test_search_tool_filters_by_category_and_price(catalog):
    _, products = execute_tool(
        "search_products", {"category": "electronics", "max_price": 50}
    )
    names = {p["name"] for p in products}
    assert "USB Cable" in names  # $9, electronics
    assert "Wireless Headphones" not in names  # $199, over budget


def test_search_tool_in_stock_only(catalog):
    _, products = execute_tool(
        "search_products", {"category": "electronics", "in_stock_only": True}
    )
    names = {p["name"] for p in products}
    assert "Wireless Headphones" in names
    assert "USB Cable" not in names  # out of stock


def test_get_product_details_tool(catalog):
    text, products = execute_tool(
        "get_product_details", {"slug": "django-in-depth"}
    )
    assert len(products) == 1
    assert products[0]["description"] == "A programming book"
    assert products[0]["stock"] == 10


def test_unknown_tool_is_handled(catalog):
    text, products = execute_tool("does_not_exist", {})
    assert "Unknown tool" in text
    assert products == []
