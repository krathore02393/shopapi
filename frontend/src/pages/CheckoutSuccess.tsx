import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PaymentAPI } from "../api/endpoints";
import { useCart } from "../context/CartContext";
import type { Order } from "../types";

/**
 * Landing page after payment (both mock and real Stripe redirect here).
 * It confirms the session with the backend, which verifies payment and creates
 * the order. Confirmation is idempotent, so a refresh won't double-charge.
 */
export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const { refresh } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  const sessionId = params.get("session_id");

  useEffect(() => {
    if (ran.current) return; // guard React 18 StrictMode double-invoke
    ran.current = true;

    if (!sessionId) {
      setError("Missing payment session.");
      return;
    }
    PaymentAPI.confirm({ session_id: sessionId })
      .then((o) => {
        setOrder(o);
        refresh();
      })
      .catch((e) => {
        setError(
          e?.response?.data?.detail ?? "We couldn't confirm your payment."
        );
      });
  }, [sessionId, refresh]);

  if (error)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="text-6xl">⚠️</div>
        <h1 className="mt-4 text-xl font-semibold text-ink">
          Payment not confirmed
        </h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link to="/cart" className="btn-primary mt-6 inline-block">
          Back to cart
        </Link>
      </div>
    );

  if (!order)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-line border-t-brand-500" />
        <p className="mt-4 text-muted">Confirming your payment…</p>
      </div>
    );

  return (
    <div className="relative mx-auto max-w-lg animate-fade-in px-4 py-16 text-center">
      <div className="pointer-events-none absolute -top-6 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[110px]" />
      <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-400/15 text-4xl shadow-[0_0_40px_-8px_rgba(52,211,153,0.7)]">
        ✅
      </div>
      <h1 className="relative mt-6 text-2xl font-bold text-ink">
        Payment successful!
      </h1>
      <p className="relative mt-2 text-muted">
        Thank you — your order has been placed.
      </p>

      <div className="card relative mt-8 p-6 text-left">
        <div className="flex justify-between border-b border-line pb-3">
          <span className="font-semibold text-ink">Order #{order.id}</span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold capitalize text-emerald-300">
            {order.status}
          </span>
        </div>
        <div className="mt-3 space-y-1.5">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between text-sm text-muted"
            >
              <span>
                {item.product_name}{" "}
                <span className="text-line">× {item.quantity}</span>
              </span>
              <span className="text-ink">${item.subtotal}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold text-ink">
          <span>Total paid</span>
          <span className="neon">${order.total}</span>
        </div>
      </div>

      <div className="relative mt-8 flex justify-center gap-3">
        <Link to="/orders" className="btn-primary">
          View my orders
        </Link>
        <Link to="/" className="btn-ghost">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
