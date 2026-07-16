"""Anthropic client helper.

Centralizes client construction and the "is AI configured?" check so every
feature degrades gracefully when no API key is set.
"""
from functools import lru_cache

from django.conf import settings
from rest_framework.exceptions import APIException


class AIUnavailable(APIException):
    status_code = 503
    default_detail = (
        "AI features aren't configured. Add an ANTHROPIC_API_KEY to enable them."
    )
    default_code = "ai_unavailable"


def is_ai_enabled() -> bool:
    return bool(settings.ANTHROPIC_API_KEY)


@lru_cache(maxsize=1)
def get_client():
    """Return a cached Anthropic client, or raise AIUnavailable if unconfigured."""
    if not is_ai_enabled():
        raise AIUnavailable()
    import anthropic

    return anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)


MODEL = settings.AI_MODEL
