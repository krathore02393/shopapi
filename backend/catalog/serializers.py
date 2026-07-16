from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(source="products.count", read_only=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "product_count")
        read_only_fields = ("slug",)


class ProductSerializer(serializers.ModelSerializer):
    seller_name = serializers.CharField(source="seller.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    in_stock = serializers.BooleanField(read_only=True)
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "slug",
            "description",
            "price",
            "stock",
            "in_stock",
            "is_active",
            "image_url",
            "category",
            "category_name",
            "seller",
            "seller_name",
            "avg_rating",
            "review_count",
            "created_at",
        )
        read_only_fields = ("slug", "seller", "created_at")

    def get_avg_rating(self, obj) -> float | None:
        # Prefer the annotated value (set on catalog querysets); fall back to a
        # query so the serializer is correct even when reused elsewhere.
        val = getattr(obj, "avg_rating_ann", None)
        if val is None and hasattr(obj, "reviews"):
            from django.db.models import Avg

            val = obj.reviews.aggregate(a=Avg("rating"))["a"]
        return round(val, 1) if val is not None else None

    def get_review_count(self, obj) -> int:
        val = getattr(obj, "review_count_ann", None)
        if val is not None:
            return val
        return obj.reviews.count() if hasattr(obj, "reviews") else 0

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value
