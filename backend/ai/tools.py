"""Tools the shopping assistant can call, plus their executors.

Each tool maps a Claude tool-call to a real query against the live catalog —
this is what makes the assistant grounded in actual inventory rather than
hallucinating products.
"""
import json

from django.db.models import Avg

from catalog.models import Product

# ---------------------------------------------------------------------------
# Tool schemas (sent to Claude)
# ---------------------------------------------------------------------------
TOOLS = [
    {
        "name": "search_products",
        "description": (
            "Search the store's live product catalog. Use this whenever the "
            "shopper asks about products, categories, prices, or wants "
            "recommendations. Returns matching products with price and stock."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Keywords to search product names/descriptions.",
                },
                "category": {
                    "type": "string",
                    "description": "Optional category slug to filter by "
                    "(e.g. 'electronics', 'books').",
                },
                "max_price": {
                    "type": "number",
                    "description": "Optional maximum price filter.",
                },
                "in_stock_only": {
                    "type": "boolean",
                    "description": "If true, only return products in stock.",
                },
            },
            "required": [],
        },
    },
    {
        "name": "get_product_details",
        "description": (
            "Get full details for a single product by its slug, including the "
            "description and average rating. Use after search to answer "
            "specific questions about an item."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "slug": {"type": "string", "description": "The product's slug."},
            },
            "required": ["slug"],
        },
    },
]


def _serialize(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "price": str(product.price),
        "category": product.category.name if product.category else None,
        "in_stock": product.stock > 0,
        "image_url": product.image_url,
    }


def _search_products(
    query: str = "", category: str = "", max_price=None, in_stock_only=False
):
    qs = Product.objects.filter(is_active=True).select_related("category")
    if query:
        from django.db.models import Q

        qs = qs.filter(Q(name__icontains=query) | Q(description__icontains=query))
    if category:
        qs = qs.filter(category__slug=category)
    if max_price is not None:
        qs = qs.filter(price__lte=max_price)
    if in_stock_only:
        qs = qs.filter(stock__gt=0)
    products = list(qs[:8])
    return [_serialize(p) for p in products]


def _get_product_details(slug: str):
    try:
        p = Product.objects.select_related("category").annotate(
            rating=Avg("reviews__rating")
        ).get(slug=slug, is_active=True)
    except Product.DoesNotExist:
        return None
    data = _serialize(p)
    data.update(
        {
            "description": p.description,
            "stock": p.stock,
            "avg_rating": round(p.rating, 1) if p.rating else None,
        }
    )
    return data


def execute_tool(name: str, tool_input: dict):
    """Run a tool call. Returns (text_for_claude, [product dicts surfaced])."""
    if name == "search_products":
        products = _search_products(
            query=tool_input.get("query", ""),
            category=tool_input.get("category", ""),
            max_price=tool_input.get("max_price"),
            in_stock_only=tool_input.get("in_stock_only", False),
        )
        text = json.dumps(products) if products else "No matching products found."
        return text, products

    if name == "get_product_details":
        details = _get_product_details(tool_input.get("slug", ""))
        if details is None:
            return "Product not found.", []
        return json.dumps(details), [details]

    return f"Unknown tool: {name}", []
