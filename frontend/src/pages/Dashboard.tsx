import { useEffect, useState } from "react";
import { SellerAPI } from "../api/endpoints";
import type { DashboardData } from "../types";
import SalesChart from "../components/SalesChart";
import AiDescriptionWriter from "../components/AiDescriptionWriter";

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="card p-5">
      <div className="text-sm text-muted">{label}</div>
      <div
        className={`mt-1 text-2xl font-extrabold ${accent ? "neon" : "text-ink"}`}
      >
        {value}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    SellerAPI.dashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );

  if (!data) return null;

  const maxTop = Math.max(...data.top_products.map((p) => p.revenue), 1);

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-4 py-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-ink">Seller Dashboard</h1>
        <span className="chip">Live</span>
      </div>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue" value={`$${data.revenue.toFixed(2)}`} accent />
        <Stat label="Units sold" value={`${data.units_sold}`} />
        <Stat label="Orders" value={`${data.order_count}`} />
        <Stat
          label="Products"
          value={`${data.products.active}/${data.products.total}`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Revenue chart */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">Revenue — last 14 days</h2>
            <span className="text-sm text-muted">
              ${data.revenue.toFixed(2)} total
            </span>
          </div>
          <div className="mt-4">
            <SalesChart series={data.sales_series} />
          </div>
        </div>

        {/* Top products */}
        <div className="card p-6">
          <h2 className="font-semibold text-ink">Top products</h2>
          <div className="mt-4 space-y-3">
            {data.top_products.length === 0 && (
              <p className="text-sm text-muted">No sales yet.</p>
            )}
            {data.top_products.map((p) => (
              <div key={p.name}>
                <div className="flex justify-between text-sm">
                  <span className="truncate text-ink">{p.name}</span>
                  <span className="text-muted">${p.revenue.toFixed(0)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent"
                    style={{ width: `${(p.revenue / maxTop) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="card mt-6 p-6">
        <h2 className="font-semibold text-ink">Recent orders</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="pb-2 font-medium">Order</th>
                <th className="pb-2 font-medium">Product</th>
                <th className="pb-2 font-medium">Qty</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Line total</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted">
                    No orders yet.
                  </td>
                </tr>
              )}
              {data.recent_orders.map((o, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="py-2.5 text-ink">#{o.order_id}</td>
                  <td className="py-2.5 text-muted">{o.product_name}</td>
                  <td className="py-2.5 text-muted">{o.quantity}</td>
                  <td className="py-2.5">
                    <span className="chip capitalize">{o.status}</span>
                  </td>
                  <td className="py-2.5 text-right text-ink">
                    ${(o.quantity * o.unit_price).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AiDescriptionWriter />
    </div>
  );
}
