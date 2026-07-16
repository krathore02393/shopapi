from django.urls import path
from rest_framework.routers import DefaultRouter

from .dashboard import SellerDashboardView
from .views import CartItemViewSet, CartView, OrderViewSet, ReviewViewSet

router = DefaultRouter()
router.register("cart/items", CartItemViewSet, basename="cart-item")
router.register("orders", OrderViewSet, basename="order")

urlpatterns = [
    path("cart/", CartView.as_view(), name="cart"),
    path("seller/dashboard/", SellerDashboardView.as_view(), name="seller-dashboard"),
    path(
        "products/<slug:product_slug>/reviews/",
        ReviewViewSet.as_view({"get": "list", "post": "create"}),
        name="product-reviews",
    ),
    *router.urls,
]
