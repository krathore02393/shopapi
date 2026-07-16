from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSeller
from catalog.models import Product
from orders.models import Review

from . import services
from .assistant import run_assistant
from .client import AIUnavailable, is_ai_enabled
from .serializers import (
    AssistantRequestSerializer,
    GenerateDescriptionSerializer,
)


@extend_schema(tags=["ai"])
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def ai_config(request):
    """Whether AI features are enabled (so the frontend can show/hide them)."""
    return Response({"enabled": is_ai_enabled()})


def _handle_ai_errors(fn):
    """Run an AI call, converting provider/parse errors into a clean 502."""
    try:
        return fn()
    except AIUnavailable:
        raise
    except Exception as exc:  # noqa: BLE001 — surface a friendly message
        return Response(
            {"detail": f"The AI service had a problem: {exc}"},
            status=status.HTTP_502_BAD_GATEWAY,
        )


@extend_schema(tags=["ai"])
class AssistantView(APIView):
    """Chat with the AI shopping assistant (grounded in the live catalog)."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = AssistantRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        def call():
            reply, products = run_assistant(data["history"], data["message"])
            return Response({"reply": reply, "products": products})

        return _handle_ai_errors(call)


@extend_schema(tags=["ai"])
class ReviewSummaryView(APIView):
    """AI-generated pros/cons summary of a product's reviews."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        product = get_object_or_404(Product, slug=slug)
        reviews = list(
            Review.objects.filter(product=product)
            .exclude(comment="")
            .values("rating", "comment")[:50]
        )
        if len(reviews) < 2:
            return Response(
                {"detail": "Not enough reviews to summarize yet."},
                status=status.HTTP_404_NOT_FOUND,
            )

        def call():
            summary = services.summarize_reviews(product.name, reviews)
            return Response(summary)

        return _handle_ai_errors(call)


@extend_schema(tags=["ai"], request=GenerateDescriptionSerializer)
class GenerateDescriptionView(APIView):
    """Generate a product description from a name + details (sellers only)."""

    permission_classes = [IsSeller]

    def post(self, request):
        serializer = GenerateDescriptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        def call():
            text = services.generate_description(
                data["name"], data["category"], data["keywords"]
            )
            return Response({"description": text})

        return _handle_ai_errors(call)
