from rest_framework import permissions


class IsSeller(permissions.BasePermission):
    """Allows access only to authenticated users with the seller role."""

    message = "Only sellers may perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_seller)


class IsCustomer(permissions.BasePermission):
    """Allows access only to authenticated users with the customer role."""

    message = "Only customers may perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_customer)


class IsOwnerOrReadOnly(permissions.BasePermission):
    """Read for anyone; write only for the object's owner (or an admin).

    The owning attribute is configurable via ``owner_field`` on the view
    (defaults to ``seller``).
    """

    message = "You can only modify your own objects."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.user and request.user.is_staff:
            return True
        owner_field = getattr(view, "owner_field", "seller")
        return getattr(obj, owner_field, None) == request.user
