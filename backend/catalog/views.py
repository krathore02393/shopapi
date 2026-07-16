from django.db.models import Avg, Count
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, viewsets

from accounts.permissions import IsOwnerOrReadOnly, IsSeller

from .filters import ProductFilter
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


@extend_schema(tags=["catalog"])
class CategoryViewSet(viewsets.ModelViewSet):
    """Product categories. Public read; admin-only write."""

    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    lookup_field = "slug"

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]


@extend_schema(tags=["catalog"])
class ProductViewSet(viewsets.ModelViewSet):
    """Products.

    - Anyone can browse (list/retrieve), with search, filtering, and ordering.
    - Only sellers can create products; only the owning seller (or an admin)
      can update or delete them.
    """

    serializer_class = ProductSerializer
    lookup_field = "slug"
    filterset_class = ProductFilter
    search_fields = ("name", "description")
    ordering_fields = ("price", "created_at", "name")
    owner_field = "seller"

    def get_queryset(self):
        qs = (
            Product.objects.select_related("seller", "category")
            .annotate(
                avg_rating_ann=Avg("reviews__rating"),
                review_count_ann=Count("reviews", distinct=True),
            )
            .order_by("-created_at")
        )
        # Sellers see all their own products; everyone else sees active ones.
        user = self.request.user
        if user.is_authenticated and user.is_seller and self.action == "list":
            own = self.request.query_params.get("mine")
            if own == "true":
                return qs.filter(seller=user)
        return qs.filter(is_active=True)

    def get_permissions(self):
        if self.action in ("create",):
            return [IsSeller()]
        if self.action in ("update", "partial_update", "destroy"):
            return [IsSeller(), IsOwnerOrReadOnly()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)
