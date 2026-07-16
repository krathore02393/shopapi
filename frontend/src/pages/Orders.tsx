import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { OrderAPI } from "../api/endpoints";
import type { Order } from "../types";

const statusStyles: Record<Order["status"], string> = {
  pending: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  paid: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  shipped: "bg-sky-400/15 text-sky-300 border-sky-400/30",
  delivered: "bg-line text-muted border-line",
  cancelled: "bg-rose-400/15 text-rose-300 border-rose-400/30",
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    OrderAPI.list()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );

  if (orders.length === 0)
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-6xl">📦</div>
        <h2 className="mt-4 text-xl font-semibold text-ink">No orders yet</h2>
        <Link to="/" className="btn-primary mt-6 inline-block">
          Start shopping
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl animate-fade-in px-4 py-8">
      <h1 className="text-2xl font-bold text-ink">Your Orders</h1>

      <div className="mt-6 space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <span className="font-semibold text-ink">
                  Order #{order.id}
                </span>
                <span className="ml-3 text-sm text-muted">
                  {new Date(order.created_at).toLocaleDateString()}
                </span>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyles[order.status]}`}
              >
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
              <span>Total</span>
              <span className="neon">${order.total}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
