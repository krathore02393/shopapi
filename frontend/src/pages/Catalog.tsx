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

  // Decorative floating cards for the hero (uses real seeded imagery).
  const heroCards = [
    {
      img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
      name: "Noise-Cancelling",
      price: "$199",
      cls: "left-0 top-6 animate-float-slow",
    },
    {
      img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
      name: "Smart Watch",
      price: "$159",
      cls: "right-4 top-0 animate-float",
    },
    {
      img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
      name: "Running Shoes",
      price: "$79",
      cls: "right-16 bottom-2 animate-float-slower",
    },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        {/* Aurora background */}
        <div className="pointer-events-none absolute inset-0">
          <div className="animate-drift-a absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-brand-600/30 blur-[110px]" />
          <div className="animate-drift-b absolute top-10 right-1/4 h-72 w-80 rounded-full bg-accent/15 blur-[120px]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(124,58,237,0.15),transparent_60%)]" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2">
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
              className="fade-up mt-5 max-w-md text-lg text-muted"
              style={{ animationDelay: "160ms" }}
            >
              Premium tech, curated for you. Secure checkout, fast delivery, and
              an AI assistant that actually helps you choose.
            </p>
            <div
              className="fade-up mt-8 flex flex-wrap items-center gap-4"
              style={{ animationDelay: "240ms" }}
            >
              <a href="#catalog" className="btn-primary">
                Shop the collection →
              </a>
              <div className="flex items-center gap-2 text-sm text-muted">
                <span className="text-amber-400">★★★★★</span>
                <span>Loved by shoppers</span>
              </div>
            </div>
            {/* Trust stats */}
            <div
              className="fade-up mt-10 flex gap-8"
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

          {/* Right: floating product cards */}
          <div className="relative hidden h-80 lg:block">
            <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/20 blur-[80px]" />
            {heroCards.map((c) => (
              <div
                key={c.name}
                className={`absolute w-44 overflow-hidden rounded-2xl border border-line bg-surface/80 shadow-2xl backdrop-blur ${c.cls}`}
              >
                <img
                  src={c.img}
                  alt={c.name}
                  className="h-28 w-full object-cover"
                />
                <div className="p-3">
                  <div className="truncate text-sm font-medium text-ink">
                    {c.name}
                  </div>
                  <div className="text-sm font-bold neon">{c.price}</div>
                </div>
              </div>
            ))}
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
