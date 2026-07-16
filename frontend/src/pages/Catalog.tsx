import { useEffect, useMemo, useState } from "react";
import { CatalogAPI } from "../api/endpoints";
import type { Category, Product } from "../types";
import ProductCard from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";

export default function Catalog() {
  const { user } = useAuth();
  const { add } = useCart();
  const notify = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Debounce the search box so we don't fire a request per keystroke.
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    CatalogAPI.categories().then(setCategories).catch(() => {});
  }, []);

  // Reset to the first page whenever filters change.
  useEffect(() => {
    setLoading(true);
    setPage(1);
    CatalogAPI.products({ search: debounced, category, ordering, page: 1 })
      .then((d) => {
        setProducts(d.results);
        setHasMore(Boolean(d.next));
      })
      .finally(() => setLoading(false));
  }, [debounced, category, ordering]);

  const loadMore = () => {
    const next = page + 1;
    setLoadingMore(true);
    CatalogAPI.products({ search: debounced, category, ordering, page: next })
      .then((d) => {
        setProducts((prev) => [...prev, ...d.results]);
        setHasMore(Boolean(d.next));
        setPage(next);
      })
      .finally(() => setLoadingMore(false));
  };

  const canBuy = user?.role === "customer";

  const handleAdd = async (p: Product) => {
    if (!user) {
      notify("Please sign in to add items", "error");
      return;
    }
    if (!canBuy) {
      notify("Only customers can add to cart", "error");
      return;
    }
    try {
      await add(p.id);
      notify(`Added "${p.name}" to cart`);
    } catch {
      notify("Could not add to cart", "error");
    }
  };

  const skeletons = useMemo(() => Array.from({ length: 8 }), []);

  // Bento tiles for the hero (real seeded imagery, neatly arranged).
  const bento = [
    {
      img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
      name: "Noise-Cancelling Headphones",
      price: "$199",
      tag: "Bestseller",
      span: "row-span-2",
      float: "animate-float-slow",
    },
    {
      img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
      name: "Smart Watch",
      price: "$159",
      tag: "New",
      span: "",
      float: "animate-float",
    },
    {
      img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
      name: "Running Shoes",
      price: "$79",
      tag: "",
      span: "",
      float: "animate-float-slower",
    },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        {/* Layered background: dot grid + drifting aurora */}
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1px)",
              backgroundSize: "30px 30px",
              maskImage:
                "radial-gradient(ellipse 75% 55% at 50% 0%, black, transparent)",
              WebkitMaskImage:
                "radial-gradient(ellipse 75% 55% at 50% 0%, black, transparent)",
            }}
          />
          <div className="animate-drift-a absolute -top-20 left-[18%] h-72 w-72 rounded-full bg-brand-600/30 blur-[120px]" />
          <div className="animate-drift-b absolute top-4 right-[12%] h-80 w-80 rounded-full bg-accent/12 blur-[130px]" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr]">
          {/* Left: copy */}
          <div>
            <span
              className="chip fade-up inline-flex items-center gap-2"
              style={{ animationDelay: "0ms" }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              New season · Live now
            </span>
            <h1
              className="fade-up mt-5 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl"
              style={{ animationDelay: "80ms" }}
            >
              Gear that actually
              <br />
              <span className="neon-animated">performs.</span>
            </h1>
            <p
              className="fade-up mt-5 max-w-md text-lg leading-relaxed text-muted"
              style={{ animationDelay: "160ms" }}
            >
              Premium tech, curated for you. Secure checkout, fast delivery, and
              an AI assistant that actually helps you choose.
            </p>
            <div
              className="fade-up mt-8 flex flex-wrap items-center gap-5"
              style={{ animationDelay: "240ms" }}
            >
              <a href="#catalog" className="btn-primary">
                Shop the collection →
              </a>
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {["A", "K", "R", "M"].map((l, i) => (
                    <span
                      key={l}
                      className="grid h-7 w-7 place-items-center rounded-full border-2 border-bg bg-gradient-to-br from-brand-500 to-brand-700 text-[11px] font-bold text-white"
                      style={{ zIndex: 10 - i }}
                    >
                      {l}
                    </span>
                  ))}
                </div>
                <div className="text-sm">
                  <span className="text-amber-400">★★★★★</span>
                  <div className="text-xs text-muted">2,400+ happy shoppers</div>
                </div>
              </div>
            </div>
            {/* Trust stats */}
            <div
              className="fade-up mt-10 flex gap-10"
              style={{ animationDelay: "320ms" }}
            >
              {[
                ["Free", "Shipping"],
                ["Secure", "Checkout"],
                ["AI", "Assistant"],
              ].map(([a, b]) => (
                <div key={b}>
                  <div className="text-lg font-bold neon">{a}</div>
                  <div className="text-xs uppercase tracking-wide text-muted">
                    {b}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: featured product with floating info chips */}
          <div className="relative hidden lg:block">
            <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/25 blur-[90px]" />

            <div className="relative mx-auto w-[20rem]">
              {/* Main product */}
              <div className="animate-float-slow overflow-hidden rounded-[2rem] border border-line bg-surface shadow-2xl">
                <img
                  src={bento[0].img}
                  alt={bento[0].name}
                  className="aspect-[4/5] w-full object-cover"
                />
                <div className="flex items-center justify-between p-4">
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      {bento[0].name}
                    </div>
                    <div className="text-xs text-muted">Premium audio</div>
                  </div>
                  <div className="text-lg font-extrabold neon">
                    {bento[0].price}
                  </div>
                </div>
              </div>

              {/* Floating rating chip */}
              <div
                className="animate-float absolute -left-8 top-12 rounded-2xl border border-line bg-surface/90 px-4 py-3 shadow-xl backdrop-blur"
                style={{ animationDelay: "300ms" }}
              >
                <div className="text-xs text-muted">Rating</div>
                <div className="flex items-center gap-1 font-bold text-ink">
                  4.9 <span className="text-amber-400">★</span>
                </div>
              </div>

              {/* Floating "in stock" pill */}
              <div
                className="animate-float-slower absolute -right-6 top-1/3 flex items-center gap-2 rounded-full border border-line bg-surface/90 px-4 py-2.5 shadow-xl backdrop-blur"
                style={{ animationDelay: "420ms" }}
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-sm font-medium text-ink">In stock</span>
              </div>

              {/* Floating free-shipping chip */}
              <div
                className="animate-float absolute -bottom-5 left-6 flex items-center gap-2 rounded-2xl border border-line bg-surface/90 px-4 py-3 shadow-xl backdrop-blur"
                style={{ animationDelay: "540ms" }}
              >
                <span className="text-lg">🚚</span>
                <div>
                  <div className="text-xs text-muted">Delivery</div>
                  <div className="text-sm font-semibold text-ink">
                    Free & fast
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div id="catalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10">
        {/* Controls */}
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="input sm:max-w-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input sm:w-auto"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.product_count})
              </option>
            ))}
          </select>
          <select
            value={ordering}
            onChange={(e) => setOrdering(e.target.value)}
            className="input sm:w-auto"
          >
            <option value="-created_at">Newest</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {loading
            ? skeletons.map((_, i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-2xl border border-line bg-surface"
                />
              ))
            : products.map((p, i) => (
                <div
                  key={p.id}
                  className="fade-up"
                  style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                >
                  <ProductCard
                    product={p}
                    canBuy={!!canBuy}
                    onAdd={handleAdd}
                  />
                </div>
              ))}
        </div>

        {!loading && products.length === 0 && (
          <div className="py-20 text-center text-muted">
            No products match your search.
          </div>
        )}

        {!loading && hasMore && (
          <div className="mt-10 text-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="btn-ghost"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
