import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { PaymentAPI } from "../api/endpoints";
import { useToast } from "../components/Toast";
import { openRazorpayCheckout } from "../lib/razorpay";
import ProductImage from "../components/ProductImage";

export default function CartPage() {
  const { cart, updateQty, remove } = useCart();
  const notify = useToast();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const session = await PaymentAPI.createSession();

      if (session.provider === "razorpay") {
        // Open Razorpay's checkout modal; on success, verify + create the order.
        const result = await openRazorpayCheckout(session);
        await PaymentAPI.confirm({
          session_id: session.session_id,
          razorpay_payment_id: result.razorpay_payment_id,
          razorpay_signature: result.razorpay_signature,
        });
        navigate(`/checkout/success?session_id=${session.session_id}`);
      } else if (session.provider === "stripe") {
        window.location.href = session.url!;
      } else {
        navigate(`/checkout/mock?session_id=${session.session_id}`);
      }
    } catch (e) {
      const msg =
        (e as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail ??
        (e as Error)?.message ??
        "Could not start checkout";
      // A cancelled Razorpay modal isn't an error worth shouting about.
      if (msg !== "Payment cancelled") notify(msg, "error");
      setCheckingOut(false);
    }
  };

  if (!cart || cart.items.length === 0)
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-6xl">🛒</div>
        <h2 className="mt-4 text-xl font-semibold text-ink">
          Your cart is empty
        </h2>
        <Link to="/" className="btn-primary mt-6 inline-block">
          Start shopping
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl animate-fade-in px-4 py-8">
      <h1 className="text-2xl font-bold text-ink">Your Cart</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="card flex items-center gap-4 p-4"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line">
                <ProductImage
                  src={item.product.image_url}
                  alt={item.product.name}
                />
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/products/${item.product.slug}`}
                  className="font-semibold text-ink transition hover:text-brand-300"
                >
                  {item.product.name}
                </Link>
                <div className="text-sm text-muted">
                  ${item.product.price} each
                </div>
              </div>
              <select
                value={item.quantity}
                onChange={(e) => updateQty(item.id, Number(e.target.value))}
                className="input w-auto px-2 py-1.5"
              >
                {Array.from({
                  length: Math.min(item.product.stock, 10),
                }).map((_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <div className="w-20 text-right font-semibold text-ink">
                ${item.subtotal}
              </div>
              <button
                onClick={() => remove(item.id)}
                className="text-muted transition hover:text-rose-400"
                aria-label="Remove"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="card h-fit p-6">
          <h2 className="text-lg font-semibold text-ink">Order summary</h2>
          <div className="mt-4 flex justify-between text-muted">
            <span>Subtotal</span>
            <span>${cart.total}</span>
          </div>
          <div className="mt-1 flex justify-between text-muted">
            <span>Shipping</span>
            <span className="text-emerald-400">Free</span>
          </div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg font-bold text-ink">
            <span>Total</span>
            <span className="neon">${cart.total}</span>
          </div>
          <button
            onClick={handleCheckout}
            disabled={checkingOut}
            className="btn-primary mt-6 w-full"
          >
            {checkingOut ? "Redirecting to payment…" : "Proceed to payment"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted">
            <span>🔒</span> Secure checkout powered by Stripe
          </p>
        </div>
      </div>
    </div>
  );
}
