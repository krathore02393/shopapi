import type { PaymentSession } from "../api/endpoints";

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

// Minimal typing for the global Razorpay constructor injected by the script.
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

export interface RazorpayResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("load failed")));
      return;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout"));
    document.body.appendChild(script);
  });
}

/**
 * Opens the Razorpay Checkout modal for a created session and resolves with the
 * payment result once the user pays (or rejects if they dismiss it).
 */
export async function openRazorpayCheckout(
  session: PaymentSession
): Promise<RazorpayResult> {
  await loadScript();
  if (!window.Razorpay) throw new Error("Razorpay unavailable");

  return new Promise<RazorpayResult>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: session.key_id,
      order_id: session.order_id,
      amount: session.amount_paise,
      currency: session.currency,
      name: "ShopAPI",
      description: "Order payment",
      prefill: {
        name: session.customer_name,
        email: session.customer_email,
      },
      theme: { color: "#7c3aed" },
      handler: (resp: unknown) => resolve(resp as RazorpayResult),
      modal: {
        ondismiss: () => reject(new Error("Payment cancelled")),
      },
    });
    rzp.open();
  });
}
