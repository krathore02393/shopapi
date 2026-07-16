"""Celery application for ShopAPI.

If no broker is configured (``CELERY_BROKER_URL`` unset), tasks run eagerly —
inline and synchronously — so the project works with zero infrastructure. Point
it at a real Redis broker and start a worker to process jobs asynchronously.
"""
import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

app = Celery("shopapi")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()


@app.task(bind=True)
def debug_task(self):
    print(f"Request: {self.request!r}")
