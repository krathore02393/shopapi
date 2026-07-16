from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCustomer
from catalog.models import Product

from .models import Cart, CartItem, Order, Review
from .serializers import (
    CartItemSerializer,
    CartSerializer,
    OrderSerializer,
    OrderStatusSerializer,
    ReviewSerializer,
)
from .services import checkout


def _get_or_create_cart(user) -> Cart:
    cart, _ = Cart.objects.get_or_create(customer=user)
    return cart


@extend_schema(tags=["cart"])
class CartView(APIView):
    """Retrieve the current customer's cart."""

    permission_classes = [IsCustomer]

    def get(self, request):
        cart = _get_or_create_cart(request.user)
        return Response(CartSerializer(cart).data)


@extend_schema(tags=["cart"])
class CartItemViewSet(
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Add, update quantity, or remove items in the current customer's cart."""

    serializer_class = CartItemSerializer
    permission_classes = [IsCustomer]

    def get_queryset(self):
        return CartItem.objects.filter(cart__customer=self.request.user)

    def perform_create(self, serializer):
        cart = _get_or_create_cart(self.request.user)
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data.get("quantity", 1)
        # Adding an existing product increments its quantity instead of erroring.
        item, created = CartItem.objects.get_or_create(
            cart=cart, product=product, defaults={"quantity": quantity}
        )
        if not created:
            item.quantity += quantity
            item.save()
        serializer.instance = item


@extend_schema(tags=["orders"])
class OrderViewSet(
    mixins.RetrieveModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet
):
    """List and retrieve orders.

    - Customers see their own orders.
    - Sellers see orders that contain one of their products.
    - Admins see everything.
    """

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.prefetch_related("items").select_related("customer")
        if user.is_staff:
            return qs
        if user.is_seller:
            return qs.filter(items__product__seller=user).distinct()
        return qs.filter(customer=user)

    @extend_schema(request=None, responses=OrderSerializer)
    @action(detail=False, methods=["post"], permission_classes=[IsCustomer])
    def checkout(self, request):
        """Create an order from the current customer's cart."""
        cart = _get_or_create_cart(request.user)
        order = checkout(cart)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=OrderStatusSerializer, responses=OrderSerializer)
    @action(detail=True, methods=["patch"], url_path="status")
    def set_status(self, request, pk=None):
        """Update order status (seller of a contained product, or admin)."""
        order = self.get_object()
        user = request.user
        is_related_seller = order.items.filter(product__seller=user).exists()
        if not (user.is_staff or is_related_seller):
            return Response(
                {"detail": "Not allowed to change this order's status."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = OrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(OrderSerializer(order).data)


@extend_schema(tags=["reviews"])
class ReviewViewSet(
    mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet
):
    """Product reviews. Anyone can read; only verified purchasers can post."""

    serializer_class = ReviewSerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsCustomer()]

    def get_product(self):
        return get_object_or_404(Product, slug=self.kwargs["product_slug"])

    def get_queryset(self):
        return Review.objects.filter(
            product__slug=self.kwargs["product_slug"]
        ).select_related("customer")

    def perform_create(self, serializer):
        product = self.get_product()
        user = self.request.user
        # Verified-purchase rule: must have a delivered/paid order for this product.
        purchased = Order.objects.filter(
            customer=user,
            items__product=product,
        ).filter(
            Q(status=Order.Status.PAID)
            | Q(status=Order.Status.SHIPPED)
            | Q(status=Order.Status.DELIVERED)
        ).exists()
        if not purchased:
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied("You can only review products you've purchased.")
        if Review.objects.filter(product=product, customer=user).exists():
            from rest_framework.exceptions import ValidationError

            raise ValidationError("You've already reviewed this product.")
        serializer.save(product=product, customer=user)
