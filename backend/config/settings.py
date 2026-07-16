"""
Django settings for ShopAPI.

Configuration is driven by environment variables (see .env.example) so the same
code runs locally and in production without edits.
"""
from datetime import timedelta
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DEBUG=(bool, False),
)
# Read .env if present (local dev). In production, real env vars take precedence.
environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("SECRET_KEY", default="django-insecure-dev-key-change-me")
DEBUG = env("DEBUG")
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost", "127.0.0.1"])

# ---------------------------------------------------------------------------
# Applications
# ---------------------------------------------------------------------------
DJANGO_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

THIRD_PARTY_APPS = [
    "rest_framework",
    "rest_framework_simplejwt",
    "django_filters",
    "drf_spectacular",
    "corsheaders",
]

LOCAL_APPS = [
    "accounts",
    "catalog",
    "orders",
    "payments",
    "notifications",
    "wishlist",
    "ai",
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# ---------------------------------------------------------------------------
# Database — Postgres via DATABASE_URL in prod, SQLite fallback for quick start
# ---------------------------------------------------------------------------
DATABASES = {
    "default": env.db(
        "DATABASE_URL",
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}",
    )
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

AUTH_USER_MODEL = "accounts.User"

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---------------------------------------------------------------------------
# Django REST Framework
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ),
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 12,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": "60/min",
        "user": "200/min",
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

SPECTACULAR_SETTINGS = {
    "TITLE": "ShopAPI",
    "DESCRIPTION": "A production-grade e-commerce REST API — auth, catalog, cart, "
    "atomic checkout, and verified-purchase reviews.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
}

# ---------------------------------------------------------------------------
# CORS — allow the React dev server + any configured frontend origin
# ---------------------------------------------------------------------------
CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:5173", "http://127.0.0.1:5173"],
)
# Allow any Render-hosted frontend without hardcoding the exact URL — the
# deployed frontend's subdomain isn't known until the blueprint provisions it.
CORS_ALLOWED_ORIGIN_REGEXES = [r"^https://.*\.onrender\.com$"]
CSRF_TRUSTED_ORIGINS = ["https://*.onrender.com"]

# ---------------------------------------------------------------------------
# Payments (Stripe)
# ---------------------------------------------------------------------------
# If no secret key is configured, the payment layer runs in MOCK mode: it
# simulates the full checkout → pay → confirm flow in-app so the project works
# with zero setup. Drop in real test keys from https://dashboard.stripe.com
# (Developers → API keys) and it switches to live Stripe Checkout automatically.
STRIPE_SECRET_KEY = env("STRIPE_SECRET_KEY", default="")
STRIPE_PUBLISHABLE_KEY = env("STRIPE_PUBLISHABLE_KEY", default="")
STRIPE_WEBHOOK_SECRET = env("STRIPE_WEBHOOK_SECRET", default="")
STRIPE_CURRENCY = env("STRIPE_CURRENCY", default="usd")

# Razorpay (India). Test keys look like rzp_test_xxx / a secret.
RAZORPAY_KEY_ID = env("RAZORPAY_KEY_ID", default="")
RAZORPAY_KEY_SECRET = env("RAZORPAY_KEY_SECRET", default="")
RAZORPAY_CURRENCY = env("RAZORPAY_CURRENCY", default="INR")

# Active provider is chosen by whichever keys are present. With none, the
# payment layer runs in a fully in-app MOCK mode so the project works instantly.
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
    PAYMENT_PROVIDER = "razorpay"
elif STRIPE_SECRET_KEY:
    PAYMENT_PROVIDER = "stripe"
else:
    PAYMENT_PROVIDER = "mock"
PAYMENTS_MOCK_MODE = PAYMENT_PROVIDER == "mock"

# Where the frontend lives (used for payment redirects and email links).
# On Render, FRONTEND_HOST is auto-wired from the frontend service; locally it
# falls back to the Vite dev server.
FRONTEND_URL = env("FRONTEND_URL", default="")
if not FRONTEND_URL:
    _frontend_host = env("FRONTEND_HOST", default="")
    FRONTEND_URL = (
        f"https://{_frontend_host}" if _frontend_host else "http://localhost:5173"
    )

# ---------------------------------------------------------------------------
# Email
# ---------------------------------------------------------------------------
# With no SMTP host configured, email is printed to the console — so welcome /
# order / password-reset emails work instantly in dev. Set EMAIL_HOST (e.g. a
# Gmail app password or Mailtrap) to send real mail in production.
EMAIL_HOST = env("EMAIL_HOST", default="")
if EMAIL_HOST:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_PORT = env.int("EMAIL_PORT", default=587)
    EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=True)
    EMAIL_HOST_USER = env("EMAIL_HOST_USER", default="")
    EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", default="")
else:
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="ShopAPI <no-reply@shopapi.dev>")

# ---------------------------------------------------------------------------
# Celery — async task queue
# ---------------------------------------------------------------------------
# No broker configured → run tasks eagerly (inline), so emails still send with
# zero infrastructure. Set CELERY_BROKER_URL=redis://localhost:6379/0 and run a
# worker (`celery -A config worker`) to process them asynchronously.
_celery_broker = env("CELERY_BROKER_URL", default="")
CELERY_TASK_ALWAYS_EAGER = not bool(_celery_broker)
# Fall back to an in-memory broker in eager mode so no connection is attempted.
CELERY_BROKER_URL = _celery_broker or "memory://"
CELERY_RESULT_BACKEND = env("CELERY_RESULT_BACKEND", default="cache+memory://")
CELERY_TASK_EAGER_PROPAGATES = True
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"

# ---------------------------------------------------------------------------
# AI (Anthropic Claude)
# ---------------------------------------------------------------------------
# With no API key configured, the AI endpoints run in a graceful "not
# configured" mode (they return a friendly 503) so the app never breaks. Add an
# ANTHROPIC_API_KEY from https://console.anthropic.com to switch them on.
ANTHROPIC_API_KEY = env("ANTHROPIC_API_KEY", default="")
# Claude Opus 4.8 is the current top model. Swap to claude-haiku-4-5 for lower
# cost/latency, or claude-sonnet-5 for a middle ground.
AI_MODEL = env("AI_MODEL", default="claude-opus-4-8")
AI_ENABLED = bool(ANTHROPIC_API_KEY)
