import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";

/**
 * In-app mock of a Stripe Checkout page. Shown only when the backend runs in
 * mock mode (no Stripe keys). With real keys, the shopper is redirected to
 * Stripe's real hosted page instead and never sees this. The card is a Stripe
 * test card so the demo mirrors the real thing.
 */
export default function MockPayment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { cart } = useCart();
  const [processing, setProcessing] = useState(false);

  const sessionId = params.get("session_id") ?? "";

  const pay = () => {
    if (!sessionId) {
      notify("Missing payment session", "error");
      return;
    }
    setProcessing(true);
    // Simulate network latency to Stripe, then hand off to the success page,
    // which calls the confirm endpoint (the single source of truth).
    setTimeout(() => {
      navigate(`/checkout/success?session_id=${sessionId}`);
    }, 1200);
  };

  return (
    <div className="relative min-h-[85vh]">
      <div className="pointer-events-none absolute -top-16 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-brand-600/20 blur-[110px]" />
      <div className="relative mx-auto max-w-md px-4 py-12">
        <div className="mb-4 flex items-center justify-center gap-2 text-sm font-medium text-muted">
          <span className="rounded bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
            TEST MODE
          </span>
          Mock Stripe Checkout
        </div>

        <div className="card overflow-hidden p-0">
          <div className="bg-gradient-to-br from-brand-600 to-brand-700 px-6 py-6 text-white">
            <div className="text-sm opacity-80">Pay ShopAPI</div>
            <div className="mt-1 text-3xl font-bold">${cart?.total ?? "—"}</div>
          </div>

          <div className="space-y-4 p-6">
            <div>
              <label className="text-sm font-medium text-ink">Email</label>
              <input readOnly value="customer@demo.com" className="input mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium text-ink">
                Card information
              </label>
              <div className="mt-1 overflow-hidden rounded-xl border border-line">
                <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2.5">
                  <span className="text-sm tracking-widest text-ink">
                    4242 4242 4242 4242
                  </span>
                  <span className="ml-auto text-lg">💳</span>
                </div>
                <div className="flex">
                  <input
                    readOnly
                    value="12 / 34"
                    className="w-1/2 border-r border-line bg-surface-2 px-4 py-2.5 text-sm text-ink outline-none"
                  />
                  <input
                    readOnly
                    value="123"
                    className="w-1/2 bg-surface-2 px-4 py-2.5 text-sm text-ink outline-none"
                  />
                </div>
              </div>
              <p className="mt-1.5 text-xs text-muted">
                Test card prefilled — no real charge is made.
              </p>
            </div>

            <button
              onClick={pay}
              disabled={processing}
              className="btn-primary w-full"
            >
              {processing ? "Processing payment…" : `Pay $${cart?.total ?? ""}`}
            </button>
            <button
              onClick={() => navigate("/cart")}
              className="w-full text-center text-sm text-muted transition hover:text-ink"
            >
              Cancel and return to cart
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          🔒 This is a simulated payment. Add Stripe test keys to use the real
          hosted checkout.
        </p>
      </div>
    </div>
  );
}
