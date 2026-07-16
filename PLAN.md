# ShopAPI — Production-Grade E-Commerce REST API

> A backend that looks like it came from a real company.
> Django REST Framework · JWT auth · Postgres · Docker · CI/CD · Live deploy

---

## 0. The goal (read this first)

Recruiters skip "todo app" repos. They stop on repos that show you can ship
**production software**. Every decision below exists to send one of these signals:

- I can design a clean, secure REST API
- I write tests
- I containerize and deploy
- I use a modern Git workflow (CI/CD)
- I document my work

The **deliverable that gets interviews** is:
`Live Swagger URL` + `green CI badge` + `great README` — all clickable from your portfolio.

---

## 1. What we're building

**ShopAPI** — an inventory + e-commerce backend.

**Actors / roles:**
- `Admin` — full control, manages everything
- `Seller` — creates & manages their own products, sees orders for their products
- `Customer` — browses products, manages cart, places orders

**Core resources:**
- Users (with roles)
- Categories
- Products (owned by a seller, has stock)
- Cart / CartItems (per customer)
- Orders / OrderItems (checkout snapshots price + decrements stock)
- Reviews (customer reviews a product they purchased)

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Django 5 + Django REST Framework | Your strength |
| Auth | `djangorestframework-simplejwt` | JWT access/refresh |
| DB | PostgreSQL (SQLite for local quick start) | Prod-realistic |
| API docs | `drf-spectacular` | Auto Swagger/OpenAPI UI |
| Filtering | `django-filter` | Search/filter/ordering |
| Tests | `pytest` + `pytest-django` + `factory_boy` | Readable tests + fixtures |
| Container | Docker + docker-compose | "Runs in prod" signal |
| CI | GitHub Actions | Lint + test on every push |
| Deploy | Railway or Render (free tier) | Clickable live URL |
| Lint/format | `ruff` + `black` | Clean-code signal |

---

## 3. Data model (the schema)

```
User (extend AbstractUser)
  - role: choices[admin, seller, customer]

Category
  - name, slug

Product
  - seller (FK User)
  - category (FK Category)
  - name, description, slug
  - price (Decimal)
  - stock (int)
  - is_active (bool)
  - created_at, updated_at

Cart  (one per customer)
  - customer (OneToOne User)
CartItem
  - cart (FK), product (FK), quantity

Order
  - customer (FK User)
  - status: choices[pending, paid, shipped, delivered, cancelled]
  - total (Decimal, snapshot)
  - created_at
OrderItem
  - order (FK), product (FK)
  - quantity, unit_price (snapshot of price at purchase)

Review
  - product (FK), customer (FK)
  - rating (1-5), comment, created_at
  - unique_together(product, customer)
```

**Key "senior" touches to highlight in README:**
- Order stores a **price snapshot** (prices change; orders must not)
- Checkout **decrements stock atomically** (`select_for_update` in a transaction)
- Reviews only allowed if the customer **actually purchased** the product

---

## 4. API surface (endpoints)

```
Auth
  POST   /api/auth/register/
  POST   /api/auth/login/          -> access + refresh
  POST   /api/auth/refresh/
  POST   /api/auth/password/reset/

Catalog (public read, seller/admin write)
  GET    /api/categories/
  GET    /api/products/            ?search= &category= &min_price= &ordering=
  GET    /api/products/{slug}/
  POST   /api/products/            (seller)
  PATCH  /api/products/{slug}/     (owner seller or admin)
  DELETE /api/products/{slug}/

Cart (customer)
  GET    /api/cart/
  POST   /api/cart/items/
  PATCH  /api/cart/items/{id}/
  DELETE /api/cart/items/{id}/

Orders
  POST   /api/orders/checkout/     (creates order from cart)
  GET    /api/orders/              (own orders; sellers see orders w/ their products)
  GET    /api/orders/{id}/
  PATCH  /api/orders/{id}/status/  (seller/admin)

Reviews
  GET    /api/products/{slug}/reviews/
  POST   /api/products/{slug}/reviews/   (must have purchased)
```

Plus auto-generated:
```
  GET /api/docs/        Swagger UI
  GET /api/schema/      OpenAPI schema
```

---

## 5. Build order (weekend schedule)

### Day 1 — Foundation & core API
1. `[ ]` Project scaffold: venv, `pip install`, `django-admin startproject config .`
2. `[ ]` Split settings or use `django-environ` + `.env` (no secrets in git)
3. `[ ]` Custom `User` model with `role` (do this FIRST — painful to change later)
4. `[ ]` Apps: `accounts`, `catalog`, `orders`
5. `[ ]` Models + migrations for all resources
6. `[ ]` JWT auth: register / login / refresh + serializers
7. `[ ]` Custom permissions: `IsSeller`, `IsOwnerOrReadOnly`, `IsCustomer`
8. `[ ]` Product + Category viewsets with filtering/search/ordering
9. `[ ]` `drf-spectacular` wired up → `/api/docs/` works
10. `[ ]` Seed script / fixtures with sample data

### Day 2 — Quality & ship
11. `[ ]` Cart endpoints
12. `[ ]` Checkout: atomic order creation + stock decrement (transaction)
13. `[ ]` Reviews with "must have purchased" rule
14. `[ ]` Tests with pytest (aim 80%+): auth, permissions, checkout, stock edge cases
15. `[ ]` `ruff` + `black` clean
16. `[ ]` Dockerfile + docker-compose (web + postgres)
17. `[ ]` GitHub Actions: lint + test on push (green badge)
18. `[ ]` Deploy to Railway/Render → live URL
19. `[ ]` Polished README (see §7)
20. `[ ]` Push to GitHub, add topics/description

### Phase 2 (later — great for GitHub history)
- `[ ]` Celery + Redis: send email on order placed
- `[ ]` Redis caching on product list
- `[ ]` Rate limiting / throttling per role
- `[ ]` Stripe test-mode payment on checkout
- `[ ]` Coverage badge + `pre-commit` hooks

---

## 6. Tests that impress (what to actually assert)

- Registration creates a user with correct role
- Login returns valid JWT; protected route rejects no/invalid token
- A seller **cannot** edit another seller's product (403)
- A customer **cannot** create a product (403)
- Checkout with insufficient stock returns 400 and **does not** create an order
- Checkout decrements stock by exactly the ordered quantity
- Order stores the price at purchase time, unaffected by later price changes
- Review blocked for a product the customer never bought

These edge-case tests are what separate you from bootcamp portfolios.

---

## 7. README outline (the thing recruiters read)

```
# ShopAPI
[CI badge] [coverage badge] [license]

One-line pitch. Live demo → <swagger url>

## Features
- JWT auth with role-based access (admin/seller/customer)
- Product catalog with search, filtering, pagination
- Cart & atomic checkout with stock management
- Verified-purchase reviews
- Auto OpenAPI/Swagger docs

## Live demo
- API docs (try it live): <url>/api/docs/
- Test credentials: customer@demo.com / ...

## Screenshots
[Swagger UI screenshot]  [ERD diagram]

## Tech stack
...

## Running locally
docker-compose up   (3 lines, copy-paste works)

## Running tests
pytest

## Architecture notes
- Why price snapshots on orders
- How atomic stock decrement prevents overselling
- Permission model
```

A README like this + a clickable live Swagger link is worth more than the code itself.

---

## 8. Anti-patterns to avoid (recruiter red flags)

- ❌ Secrets / `.env` committed to git
- ❌ `SECRET_KEY` hardcoded, `DEBUG=True` in "prod"
- ❌ No tests, or tests that only test Django itself
- ❌ Giant single `views.py` with 1000 lines
- ❌ Business logic in views instead of services/model methods
- ❌ A README that just says "Django project. Run manage.py runserver."
- ❌ 15 abandoned repos instead of 1 finished one

---

## 9. Definition of done

- [ ] `docker-compose up` boots the whole thing on a fresh machine
- [ ] Live URL loads Swagger and you can register → login → browse → checkout
- [ ] CI is green on GitHub
- [ ] README has live link, screenshots, and setup in <5 commands
- [ ] Repo is public, well-named, with a description and topics
- [ ] Linked on your portfolio / LinkedIn / resume
```
