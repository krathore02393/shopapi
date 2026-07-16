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

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[42rem] -translate-x-1/2 rounded-full bg-brand-600/25 blur-[120px]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <span className="chip inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> New season · Live now
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Gear that actually
            <br />
            <span className="neon">performs.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            A curated catalog powered by a production-grade Django REST API —
            secure auth, atomic checkout, and Stripe payments.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#catalog" className="btn-primary">
              Shop the collection →
            </a>
            <span className="text-sm text-muted">
              {products.length ? `${products.length}+ products` : ""}
            </span>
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
            : products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  canBuy={!!canBuy}
                  onAdd={handleAdd}
                />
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
