from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user with a role that drives permissions across the API.

    We extend AbstractUser (rather than swapping in email-only auth) to keep
    Django admin and the auth ecosystem working out of the box, while adding
    the one field the domain needs: ``role``.
    """

    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        SELLER = "seller", "Seller"
        CUSTOMER = "customer", "Customer"

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.CUSTOMER,
    )
    email = models.EmailField(unique=True)

    @property
    def is_seller(self) -> bool:
        return self.role == self.Role.SELLER

    @property
    def is_customer(self) -> bool:
        return self.role == self.Role.CUSTOMER

    def __str__(self) -> str:
        return f"{self.username} ({self.role})"
