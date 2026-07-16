from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsCustomer

from .models import WishlistItem
from .serializers import WishlistItemSerializer


@extend_schema(tags=["wishlist"])
class WishlistViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """The current customer's saved products.

    - ``GET  /api/wishlist/``            list saved products
    - ``POST /api/wishlist/``            add ``{product_id}`` (idempotent)
    - ``DELETE /api/wishlist/{id}/``     remove a wishlist row
    - ``POST /api/wishlist/toggle/``     add if absent, remove if present
    """

    serializer_class = WishlistItemSerializer
    permission_classes = [IsCustomer]

    def get_queryset(self):
        return WishlistItem.objects.filter(
            customer=self.request.user
        ).select_related("product", "product__category", "product__seller")

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]
        item, _ = WishlistItem.objects.get_or_create(
            customer=request.user, product=product
        )
        return Response(
            self.get_serializer(item).data, status=status.HTTP_201_CREATED
        )

    @action(detail=False, methods=["post"])
    def toggle(self, request):
        """Toggle a product in the wishlist; returns the new state."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]
        item = WishlistItem.objects.filter(
            customer=request.user, product=product
        ).first()
        if item:
            item.delete()
            return Response({"wishlisted": False})
        WishlistItem.objects.create(customer=request.user, product=product)
        return Response({"wishlisted": True}, status=status.HTTP_201_CREATED)
