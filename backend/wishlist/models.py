from django.conf import settings
from django.db import models

from catalog.models import Product


class WishlistItem(models.Model):
    """A product a customer saved for later. One row per (customer, product)."""

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlist_items",
    )
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="wishlisted_by"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("customer", "product")
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"{self.customer.username} ♥ {self.product.name}"
