"""Small helper to render and send an HTML email (with a plain-text fallback)."""
import html as html_lib

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags


def send_html_email(subject: str, to_email: str, template: str, context: dict) -> None:
    html = render_to_string(f"emails/{template}.html", context)
    # strip_tags leaves HTML entities (e.g. &amp;) intact; unescape them so the
    # plain-text fallback shows real characters and working links.
    text = html_lib.unescape(strip_tags(html))
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html, "text/html")
    msg.send()
