"""Seller dashboard analytics — aggregates a seller's own sales."""
from datetime import timedelta

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSeller
from catalog.models import Product

from .models import OrderItem


@extend_schema(tags=["seller"])
class SellerDashboardView(APIView):
    """Revenue, order, and product stats for the authenticated seller.

    Everything is scoped to ``OrderItem``s whose product belongs to the seller,
    so a seller only ever sees their own numbers.
    """

    permission_classes = [IsSeller]

    def get(self, request):
        seller = request.user
        items = OrderItem.objects.filter(product__seller=seller)

        revenue_expr = Sum(F("quantity") * F("unit_price"))
        totals = items.aggregate(
            revenue=revenue_expr,
            units_sold=Sum("quantity"),
            order_count=Count("order", distinct=True),
        )

        products = Product.objects.filter(seller=seller)
        product_stats = {
            "total": products.count(),
            "active": products.filter(is_active=True).count(),
            "out_of_stock": products.filter(stock=0).count(),
        }

        # Revenue per day for the last 14 days (fills gaps with zero on the client).
        since = timezone.now() - timedelta(days=14)
        sales_series = list(
            items.filter(order__created_at__gte=since)
            .annotate(day=TruncDate("order__created_at"))
            .values("day")
            .annotate(revenue=revenue_expr, units=Sum("quantity"))
            .order_by("day")
        )

        # Top 5 products by revenue.
        top_products = list(
            items.values("product__name")
            .annotate(revenue=revenue_expr, units=Sum("quantity"))
            .order_by("-revenue")[:5]
        )

        # Recent orders containing this seller's products.
        recent = list(
            items.select_related("order", "order__customer")
            .order_by("-order__created_at")
            .values(
                "order__id",
                "order__status",
                "order__created_at",
                "product_name",
                "quantity",
                "unit_price",
            )[:8]
        )

        return Response(
            {
                "revenue": float(totals["revenue"] or 0),
                "units_sold": totals["units_sold"] or 0,
                "order_count": totals["order_count"] or 0,
                "products": product_stats,
                "sales_series": [
                    {
                        "day": row["day"].isoformat(),
                        "revenue": float(row["revenue"] or 0),
                        "units": row["units"] or 0,
                    }
                    for row in sales_series
                ],
                "top_products": [
                    {
                        "name": row["product__name"],
                        "revenue": float(row["revenue"] or 0),
                        "units": row["units"] or 0,
                    }
                    for row in top_products
                ],
                "recent_orders": [
                    {
                        "order_id": row["order__id"],
                        "status": row["order__status"],
                        "created_at": row["order__created_at"].isoformat(),
                        "product_name": row["product_name"],
                        "quantity": row["quantity"],
                        "unit_price": float(row["unit_price"]),
                    }
                    for row in recent
                ],
            }
        )
