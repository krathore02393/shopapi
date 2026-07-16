import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CatalogAPI } from "../api/endpoints";
import type { Product } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import Stars from "../components/Stars";
import ReviewsSection from "../components/ReviewsSection";

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { add } = useCart();
  const notify = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    CatalogAPI.product(slug)
      .then(setProduct)
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading)
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );

  if (!product)
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center text-muted">
        Product not found.{" "}
        <Link to="/" className="text-brand-400 underline">
          Back to shop
        </Link>
      </div>
    );

  const canBuy = user?.role === "customer";

  const handleAdd = async () => {
    if (!canBuy) {
      notify("Only signed-in customers can add to cart", "error");
      return;
    }
    try {
      await add(product.id, qty);
      notify(`Added ${qty} × "${product.name}" to cart`);
    } catch {
      notify("Could not add to cart", "error");
    }
  };

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-4 py-8">
      <Link to="/" className="text-sm text-muted transition hover:text-ink">
        ← Back to shop
      </Link>

      <div className="mt-4 grid gap-10 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-2">
          <div className="pointer-events-none absolute -inset-x-10 -top-20 h-40 bg-brand-600/20 blur-3xl" />
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="relative aspect-square w-full object-cover"
            />
          ) : (
            <div className="grid aspect-square place-items-center text-6xl text-line">
              🛒
            </div>
          )}
        </div>

        <div className="flex flex-col">
          {product.category_name && (
            <span className="text-sm font-medium uppercase tracking-wider text-brand-400">
              {product.category_name}
            </span>
          )}
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {product.name}
          </h1>
          <div className="mt-2 flex items-center gap-3 text-sm text-muted">
            <span>Sold by {product.seller_name}</span>
            {product.review_count > 0 && (
              <span className="flex items-center gap-1.5">
                <Stars rating={product.avg_rating ?? 0} />
                <span>
                  {product.avg_rating?.toFixed(1)} ({product.review_count})
                </span>
              </span>
            )}
          </div>

          <div className="mt-5 text-4xl font-extrabold neon">
            ${product.price}
          </div>
          <div className="mt-2 text-sm">
            {product.in_stock ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                In stock — {product.stock} available
              </span>
            ) : (
              <span className="text-rose-400">Out of stock</span>
            )}
          </div>

          <p className="mt-6 leading-relaxed text-muted">
            {product.description || "No description provided."}
          </p>

          {canBuy && (
            <div className="mt-8 flex items-center gap-3">
              <select
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                disabled={!product.in_stock}
                className="input w-auto"
              >
                {Array.from({ length: Math.min(product.stock, 10) }).map(
                  (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  )
                )}
              </select>
              <button
                onClick={handleAdd}
                disabled={!product.in_stock}
                className="btn-primary flex-1"
              >
                Add to cart
              </button>
            </div>
          )}
          {!user && (
            <Link to="/login" className="btn-primary mt-8 inline-block text-center">
              Sign in to purchase
            </Link>
          )}
        </div>
      </div>

      <ReviewsSection product={product} />
    </div>
  );
}
