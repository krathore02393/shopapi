import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link to="/" className="group flex items-center gap-2.5 text-lg font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-black text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.8)] transition group-hover:scale-105 group-hover:rotate-6">
            A
          </span>
          <span className="text-xl tracking-tight neon-animated">Aura</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
          >
            Shop
          </Link>

          {user?.role === "seller" && (
            <Link
              to="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
            >
              Dashboard
            </Link>
          )}

          {user?.role === "customer" && (
            <>
              <Link
                to="/orders"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
              >
                Orders
              </Link>
              <Link
                to="/wishlist"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
              >
                Wishlist
              </Link>
              <Link
                to="/cart"
                className="relative rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
              >
                Cart
                {itemCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-xs font-bold text-white shadow-[0_0_12px_-2px_rgba(139,92,246,0.9)]">
                    {itemCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2">
              <span className="hidden items-center gap-2 text-sm text-muted sm:flex">
                {user.username}
                <span className="chip capitalize">{user.role}</span>
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary ml-1 text-sm">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
