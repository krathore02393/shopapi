from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("session_id", "customer", "provider", "status", "amount", "order")
    list_filter = ("provider", "status")
    search_fields = ("session_id",)
