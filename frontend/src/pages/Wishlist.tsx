import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import Stars from "../components/Stars";
import ProductImage from "../components/ProductImage";

export default function Wishlist() {
  const { items, toggle } = useWishlist();
  const { add } = useCart();
  const notify = useToast();

  if (items.length === 0)
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-6xl">♡</div>
        <h2 className="mt-4 text-xl font-semibold text-ink">
          Your wishlist is empty
        </h2>
        <p className="mt-2 text-muted">
          Tap the heart on any product to save it for later.
        </p>
        <Link to="/" className="btn-primary mt-6 inline-block">
          Browse products
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-4 py-8">
      <h1 className="text-2xl font-bold text-ink">
        Your Wishlist <span className="text-muted">({items.length})</span>
      </h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map(({ id, product }) => (
          <div
            key={id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <Link
              to={`/products/${product.slug}`}
              className="relative block aspect-square overflow-hidden bg-surface-2"
            >
              <ProductImage
                src={product.image_url}
                alt={product.name}
                className="opacity-90 transition group-hover:scale-105"
              />
            </Link>
            <div className="flex flex-1 flex-col p-4">
              <Link
                to={`/products/${product.slug}`}
                className="line-clamp-2 font-semibold text-ink hover:text-brand-300"
              >
                {product.name}
              </Link>
              {product.review_count > 0 && (
                <div className="mt-1">
                  <Stars rating={product.avg_rating ?? 0} />
                </div>
              )}
              <span className="mt-2 text-lg font-extrabold neon">
                ${product.price}
              </span>
              <div className="mt-auto flex gap-2 pt-4">
                <button
                  onClick={async () => {
                    try {
                      await add(product.id);
                      notify(`Added "${product.name}" to cart`);
                    } catch {
                      notify("Could not add to cart", "error");
                    }
                  }}
                  disabled={!product.in_stock}
                  className="flex-1 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:bg-line disabled:text-muted"
                >
                  Add
                </button>
                <button
                  onClick={() => toggle(product.id)}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm text-rose-300 transition hover:border-rose-400/40"
                  aria-label="Remove from wishlist"
                >
                  ♥
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
