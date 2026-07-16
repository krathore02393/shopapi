"""Business logic for orders, kept out of views for testability and reuse."""
from django.db import transaction
from rest_framework.exceptions import ValidationError

from catalog.models import Product

from .models import Cart, Order, OrderItem


class CheckoutError(ValidationError):
    pass


@transaction.atomic
def checkout(cart: Cart) -> Order:
    """Turn a cart into an order, decrementing stock atomically.

    Correctness guarantees:
    - Runs in a single DB transaction — either the whole order commits or none of it.
    - Locks each product row with ``select_for_update`` so two concurrent
      checkouts cannot both sell the last unit (prevents overselling).
    - Snapshots ``unit_price`` and ``product_name`` onto each line item, so the
      order is unaffected by later price or catalog changes.
    """
    items = list(cart.items.select_related("product"))
    if not items:
        raise CheckoutError("Cart is empty.")

    # Lock all involved product rows up front, in a stable order (by id) to
    # avoid deadlocks between concurrent checkouts.
    product_ids = sorted(item.product_id for item in items)
    locked = {
        p.id: p
        for p in Product.objects.select_for_update().filter(id__in=product_ids)
    }

    order = Order.objects.create(customer=cart.customer, total=0)
    total = 0
    order_items = []
    for item in items:
        product = locked[item.product_id]
        if item.quantity > product.stock:
            raise CheckoutError(
                f"Insufficient stock for '{product.name}': "
                f"requested {item.quantity}, available {product.stock}."
            )
        product.stock -= item.quantity
        total += product.price * item.quantity
        order_items.append(
            OrderItem(
                order=order,
                product=product,
                product_name=product.name,
                quantity=item.quantity,
                unit_price=product.price,
            )
        )

    Product.objects.bulk_update(locked.values(), ["stock"])
    OrderItem.objects.bulk_create(order_items)
    order.total = total
    order.status = Order.Status.PAID  # payment integration is a phase-2 hook
    order.save(update_fields=["total", "status"])

    # Empty the cart now that its contents are committed to an order.
    cart.items.all().delete()
    return order
