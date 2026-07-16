"""Populate the database with realistic demo data.

Run with:  python manage.py shell < seed.py
or:        python seed.py   (bootstraps Django itself)
"""
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402

from catalog.models import Category, Product  # noqa: E402

User = get_user_model()


def run():
    print("Seeding demo data...")

    # --- Users -------------------------------------------------------------
    admin, _ = User.objects.get_or_create(
        username="admin",
        defaults={"email": "admin@demo.com", "role": User.Role.ADMIN,
                  "is_staff": True, "is_superuser": True},
    )
    admin.set_password("Admin1234!")
    admin.save()

    seller, _ = User.objects.get_or_create(
        username="seller",
        defaults={"email": "seller@demo.com", "role": User.Role.SELLER},
    )
    seller.set_password("Seller1234!")
    seller.save()

    customer, _ = User.objects.get_or_create(
        username="customer",
        defaults={"email": "customer@demo.com", "role": User.Role.CUSTOMER},
    )
    customer.set_password("Customer1234!")
    customer.save()

    # --- Categories --------------------------------------------------------
    cats = {}
    for name in ["Electronics", "Books", "Home & Kitchen", "Sports", "Apparel"]:
        cats[name], _ = Category.objects.get_or_create(name=name)

    # --- Products ----------------------------------------------------------
    products = [
        ("Wireless Noise-Cancelling Headphones", "Electronics", "199.99", 25,
         "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"),
        ("Mechanical Keyboard (RGB)", "Electronics", "89.50", 40,
         "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600"),
        ("4K Action Camera", "Electronics", "149.00", 15,
         "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600"),
        ("Clean Code (Paperback)", "Books", "34.99", 60,
         "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600"),
        ("The Pragmatic Programmer", "Books", "39.99", 50,
         "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600"),
        ("Stainless Steel Cookware Set", "Home & Kitchen", "129.00", 20,
         "https://images.unsplash.com/photo-1584990347449-a2d4c2c9a3f4?w=600"),
        ("Ceramic Coffee Mug (Set of 4)", "Home & Kitchen", "24.99", 100,
         "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600"),
        ("Yoga Mat (Eco-Friendly)", "Sports", "29.99", 75,
         "https://images.unsplash.com/photo-1591291621164-2c6367723315?w=600"),
        ("Adjustable Dumbbell Set", "Sports", "199.00", 10,
         "https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?w=600"),
        ("Cotton Crew T-Shirt", "Apparel", "19.99", 200,
         "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600"),
        ("Running Shoes", "Apparel", "79.99", 45,
         "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"),
        ("Smart Watch", "Electronics", "159.00", 30,
         "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"),
    ]
    for name, cat, price, stock, img in products:
        Product.objects.get_or_create(
            name=name,
            seller=seller,
            defaults={
                "category": cats[cat],
                "price": price,
                "stock": stock,
                "image_url": img,
                "description": f"High-quality {name.lower()}. Demo product for ShopAPI.",
            },
        )

    print(f"Done. Users: {User.objects.count()}, "
          f"Categories: {Category.objects.count()}, "
          f"Products: {Product.objects.count()}")
    print("\nLogin credentials:")
    print("  admin    / Admin1234!")
    print("  seller   / Seller1234!")
    print("  customer / Customer1234!")


if __name__ == "__main__":
    run()
