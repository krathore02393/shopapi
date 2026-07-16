# 🛍 ShopAPI — Full-Stack E-Commerce Platform

> A production-grade e-commerce application: a secure **Django REST** API with
> role-based auth and atomic checkout, paired with a polished **React + TypeScript**
> storefront.

<p>
  <img alt="CI" src="https://img.shields.io/badge/CI-passing-brightgreen">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.12-blue">
  <img alt="Django" src="https://img.shields.io/badge/Django-5.1-092E20">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB">
  <img alt="Tests" src="https://img.shields.io/badge/tests-18%20passing-brightgreen">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-lightgrey">
</p>

**Live demo:** _add your URL after deploying_ · **API docs (Swagger):** `‹your-url›/api/docs/`

---

## ✨ Highlights

This isn't a tutorial to-do app. It demonstrates the engineering a real backend
role expects:

- 🔐 **JWT authentication** with access/refresh tokens, silent refresh, and
  **role-based permissions** (admin / seller / customer).
- 🛒 **Atomic checkout** — stock is decremented inside a database transaction
  with row-level locking (`select_for_update`), so concurrent orders can never
  oversell the last unit.
- 💳 **Pluggable payment gateway** — **Razorpay** (India) and **Stripe** are both
  wired in, with a zero-config **mock mode** so the app works instantly without
  keys (the active gateway is auto-selected from whichever keys are present).
  Razorpay uses **HMAC signature verification** to prove the payment callback is
  genuine. Orders are created *only after* payment is verified, and confirmation
  is **idempotent** (a refresh or retry never double-charges or duplicates an order).
- 🧾 **Price snapshots** — orders freeze the price at purchase time, so later
  catalog edits never rewrite order history.
- 🤖 **AI features powered by Claude (Anthropic)** — a **shopping assistant** that
  uses **tool-calling to search the live catalog** and recommend real products
  (agentic AI, not a canned bot), plus AI **review summaries** (pros/cons) and an
  AI **product-description writer** for sellers. All degrade gracefully to a
  "not configured" mode until an `ANTHROPIC_API_KEY` is set.
- ⭐ **Verified-purchase reviews** with star ratings + aggregated averages —
  you can only review a product you actually bought.
- 📧 **Transactional email** via **Celery** — welcome, order-confirmation, and
  password-reset emails, sent asynchronously. Runs **inline with zero setup**;
  point it at Redis + SMTP for real async delivery.
- 🔑 **Full password-reset flow** — tokenized, single-use, no user enumeration.
- ❤️ **Wishlist** and a **seller analytics dashboard** (revenue, units, top
  products, 14-day sales chart) scoped per seller.
- 🔎 **Search, filtering, ordering & pagination** (load-more) on the catalog.
- 📖 **Auto-generated OpenAPI docs** — try every endpoint live in Swagger UI.
- ✅ **47 tests** covering auth, permissions, checkout, payments, email, wishlist,
  dashboard isolation, and the AI catalog tools.
- 🐳 **Dockerized** with a one-command `docker-compose up`, plus **GitHub Actions CI**.

---

## 🧱 Tech stack

| Layer      | Technology                                                            |
| ---------- | --------------------------------------------------------------------- |
| Backend    | Django 5 · DRF · SimpleJWT · drf-spectacular · Razorpay · Stripe      |
| AI         | Anthropic Claude (Opus 4.8) · tool-calling agent over the live catalog |
| Async      | Celery (eager-fallback) · Redis broker · transactional HTML email      |
| Database   | PostgreSQL (SQLite for zero-config local dev)                         |
| Frontend   | React 18 · TypeScript · Vite · Tailwind CSS v4 · React Router · Axios |
| Infra      | Docker · docker-compose · GitHub Actions · WhiteNoise · Gunicorn      |
| Quality    | pytest · ruff                                                         |

---

## 🚀 Quick start

### Option A — Docker (backend + Postgres, one command)

```bash
docker-compose up --build
docker-compose exec web python seed.py   # load demo data
# API → http://localhost:8000/api/docs/
```

### Option B — Run locally

**Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows  (source venv/bin/activate on macOS/Linux)
pip install -r requirements.txt
copy .env.example .env           # cp on macOS/Linux
python manage.py migrate
python seed.py                   # demo data + login accounts
python manage.py runserver
```

**Frontend**

```bash
cd frontend
npm install
npm run dev                      # → http://localhost:5173
```

### Demo accounts

| Role     | Username   | Password       |
| -------- | ---------- | -------------- |
| Customer | `customer` | `Customer1234!` |
| Seller   | `seller`   | `Seller1234!`   |
| Admin    | `admin`    | `Admin1234!`    |

The login screen also has **one-click demo login** buttons.

### Payments

Out of the box, checkout runs in **mock mode** — a realistic in-app Stripe-style
card page (test card `4242 4242 4242 4242`) that exercises the full
create-session → pay → confirm → order flow with no account needed. To use
**real Stripe Checkout**, drop your free test keys into `backend/.env`:

```env
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

Restart the server and checkout automatically redirects to Stripe's hosted page —
no code changes.

### Email & background tasks

Emails (welcome, order confirmation, password reset) work out of the box —
they **print to the backend console** and run **inline** (eager Celery). For
real async delivery, set `CELERY_BROKER_URL` + SMTP creds in `.env` and run a
worker alongside the server:

```bash
celery -A config worker -l info
```

### AI features (Claude)

The AI shopping assistant, review summaries, and description writer are fully
wired up and ship in a graceful **"not configured"** mode. Add a key to enable:

```env
ANTHROPIC_API_KEY=sk-ant-...
# AI_MODEL=claude-haiku-4-5   # optional: cheaper/faster than the Opus 4.8 default
```

The assistant uses **tool-calling** — Claude decides to call `search_products` /
`get_product_details`, which run real queries against the catalog, so its
recommendations are grounded in live inventory.

---

## 🗺 API overview

Full interactive documentation lives at **`/api/docs/`** (Swagger UI).

```
Auth
  POST   /api/auth/register/          Register (customer or seller)
  POST   /api/auth/login/             Obtain JWT + user profile
  POST   /api/auth/refresh/           Refresh access token
  GET    /api/auth/me/                Current user

Catalog
  GET    /api/products/               List (search, filter, order, paginate)
  GET    /api/products/{slug}/        Retrieve
  POST   /api/products/               Create (seller only)
  PATCH  /api/products/{slug}/        Update (owner seller / admin)
  GET    /api/categories/

Cart & Orders (customer)
  GET    /api/cart/                   View cart
  POST   /api/cart/items/             Add item
  GET    /api/orders/                 Order history

Payments (Stripe, mock-mode aware)
  GET    /api/payments/config/            Mode + publishable key
  POST   /api/payments/create-session/    Start checkout from cart
  POST   /api/payments/confirm/           Verify payment → create order (idempotent)
  POST   /api/payments/webhook/           Stripe webhook (signature-verified)

Reviews, wishlist & seller analytics
  GET    /api/products/{slug}/reviews/    List reviews (public)
  POST   /api/products/{slug}/reviews/    Add review (verified purchasers)
  GET    /api/wishlist/                   Saved products (customer)
  POST   /api/wishlist/toggle/            Toggle a product in the wishlist
  GET    /api/seller/dashboard/           Revenue / units / top products / chart

Password reset
  POST   /api/auth/password/reset/            Email a reset link
  POST   /api/auth/password/reset/confirm/    Set a new password

AI (Claude)
  GET    /api/ai/config/                          Is AI enabled?
  POST   /api/ai/assistant/                        Chat — tool-calls the catalog
  GET    /api/ai/products/{slug}/review-summary/   AI pros/cons from reviews
  POST   /api/ai/generate-description/             AI product copy (seller)

Reviews
  GET    /api/products/{slug}/reviews/    Public
  POST   /api/products/{slug}/reviews/    Verified purchasers only
```

---

## 🏛 Architecture notes

A few deliberate decisions worth calling out:

- **Custom `User` with a `role` field** drives a small set of composable DRF
  permission classes (`IsSeller`, `IsCustomer`, `IsOwnerOrReadOnly`) instead of
  scattering role checks through views.
- **Checkout is a service function**, not view logic — it runs in a single
  atomic transaction, locks the involved product rows in a stable order (to
  avoid deadlocks), validates stock, decrements it, and snapshots price and
  product name onto each line item. This is the core correctness guarantee of
  the system and is covered by tests (`tests/test_checkout.py`).
- **Config is environment-driven** (`django-environ`) so the same code runs on
  SQLite locally and Postgres in production with no edits, and no secrets in git.
- **Frontend auth** stores JWTs and transparently refreshes them via an Axios
  interceptor, so sessions survive token expiry without user friction.

---

## 🧪 Tests & linting

```bash
cd backend
pytest            # 18 tests
ruff check .      # lint
```

Tests assert the behaviour recruiters care about: unauthorized roles get `403`,
checkout with insufficient stock rolls back and creates no order, prices are
snapshotted, and reviews require a verified purchase.

---

## ☁️ Deploy (Render, free tier)

1. Push this repo to GitHub.
2. In Render: **New → Blueprint**, select the repo. `render.yaml` provisions the
   API, a Postgres database, and the static React site automatically.
3. After the first deploy, set two env vars: the backend's `CORS_ALLOWED_ORIGINS`
   to your frontend URL, and the frontend's `VITE_API_URL` to
   `https://‹backend›.onrender.com/api`. Redeploy.

---

## 🛣 Roadmap

- [x] Stripe payments at checkout (with mock mode)
- [x] Celery + email (welcome / order / password reset)
- [x] Seller dashboard (sales analytics)
- [x] Wishlist + verified-purchase reviews
- [x] AI shopping assistant (Claude, tool-calling) + review summaries + copy writer
- [ ] Redis caching on the product list
- [ ] Real-time order notifications (WebSockets)

---

## 📄 License

MIT — free to use as a reference or starting point.
