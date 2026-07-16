import { Link } from "react-router-dom";
import type { Product } from "../types";
import Stars from "./Stars";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "./Toast";

export default function ProductCard({
  product,
  onAdd,
  canBuy,
}: {
  product: Product;
  onAdd?: (p: Product) => void;
  canBuy: boolean;
}) {
  const { ids, toggle } = useWishlist();
  const notify = useToast();
  const wishlisted = ids.has(product.id);

  const onHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const now = await toggle(product.id);
      notify(now ? "Saved to wishlist ♥" : "Removed from wishlist");
    } catch {
      notify("Sign in as a customer to save items", "error");
    }
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition duration-300 hover:-translate-y-1.5 hover:border-brand-500/40 hover:shadow-[0_20px_50px_-20px_rgba(139,92,246,0.5)]">
      <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 ring-1 ring-inset ring-brand-500/20 transition group-hover:opacity-100" />

      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-surface-2"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-4xl text-line">
            🛒
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent" />
        {!product.in_stock && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-500/90 px-2 py-1 text-xs font-semibold text-white backdrop-blur">
            Sold out
          </span>
        )}
        {canBuy && (
          <button
            onClick={onHeart}
            aria-label="Toggle wishlist"
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border backdrop-blur transition ${
              wishlisted
                ? "border-rose-400/40 bg-rose-500/20 text-rose-300"
                : "border-line bg-bg/50 text-muted hover:text-rose-300"
            }`}
          >
            {wishlisted ? "♥" : "♡"}
          </button>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {product.category_name && (
          <span className="text-xs font-medium uppercase tracking-wider text-brand-400">
            {product.category_name}
          </span>
        )}
        <Link
          to={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 font-semibold text-ink transition hover:text-brand-300"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
          {product.review_count > 0 ? (
            <>
              <Stars rating={product.avg_rating ?? 0} />
              <span>({product.review_count})</span>
            </>
          ) : (
            <span className="text-line">No reviews yet</span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-extrabold neon">${product.price}</span>
          {canBuy && onAdd && (
            <button
              disabled={!product.in_stock}
              onClick={() => onAdd(product)}
              className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
