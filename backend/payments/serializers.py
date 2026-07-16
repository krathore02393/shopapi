from rest_framework import serializers


class CreateSessionResponseSerializer(serializers.Serializer):
    provider = serializers.CharField()
    mock = serializers.BooleanField()
    session_id = serializers.CharField()
    url = serializers.CharField(required=False)
    amount = serializers.CharField()
    # Razorpay-only fields
    order_id = serializers.CharField(required=False)
    key_id = serializers.CharField(required=False)
    amount_paise = serializers.IntegerField(required=False)
    currency = serializers.CharField(required=False)
    customer_name = serializers.CharField(required=False)
    customer_email = serializers.CharField(required=False)


class ConfirmRequestSerializer(serializers.Serializer):
    session_id = serializers.CharField()
    # Razorpay checkout returns these on success; ignored by other providers.
    razorpay_payment_id = serializers.CharField(required=False, allow_blank=True)
    razorpay_signature = serializers.CharField(required=False, allow_blank=True)


class ConfigSerializer(serializers.Serializer):
    provider = serializers.CharField()
    mock = serializers.BooleanField()
    publishable_key = serializers.CharField(allow_blank=True)
    razorpay_key_id = serializers.CharField(allow_blank=True)
