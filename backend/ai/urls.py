from django.urls import path

from .views import (
    AssistantView,
    GenerateDescriptionView,
    ReviewSummaryView,
    ai_config,
)

urlpatterns = [
    path("ai/config/", ai_config, name="ai-config"),
    path("ai/assistant/", AssistantView.as_view(), name="ai-assistant"),
    path(
        "ai/products/<slug:slug>/review-summary/",
        ReviewSummaryView.as_view(),
        name="ai-review-summary",
    ),
    path(
        "ai/generate-description/",
        GenerateDescriptionView.as_view(),
        name="ai-generate-description",
    ),
]
