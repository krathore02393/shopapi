import type { DashboardData } from "../types";

/**
 * Lightweight dependency-free area chart for daily revenue. Renders an SVG with
 * a gradient fill, smooth-ish polyline, and hover tooltips.
 */
export default function SalesChart({
  series,
}: {
  series: DashboardData["sales_series"];
}) {
  const W = 640;
  const H = 200;
  const pad = 24;

  if (series.length === 0)
    return (
      <div className="grid h-48 place-items-center text-sm text-muted">
        No sales in the last 14 days yet.
      </div>
    );

  const max = Math.max(...series.map((d) => d.revenue), 1);
  const stepX =
    series.length > 1 ? (W - pad * 2) / (series.length - 1) : 0;
  const x = (i: number) => pad + i * stepX;
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);

  const points = series.map((d, i) => `${x(i)},${y(d.revenue)}`).join(" ");
  const area = `${pad},${H - pad} ${points} ${x(series.length - 1)},${H - pad}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label="Daily revenue chart"
    >
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* baseline grid */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={pad}
          x2={W - pad}
          y1={pad + f * (H - pad * 2)}
          y2={pad + f * (H - pad * 2)}
          stroke="#23232e"
          strokeWidth="1"
        />
      ))}

      <polygon points={area} fill="url(#areaFill)" />
      <polyline
        points={points}
        fill="none"
        stroke="#a78bfa"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {series.map((d, i) => (
        <g key={d.day}>
          <circle cx={x(i)} cy={y(d.revenue)} r="3.5" fill="#c4b5fd">
            <title>
              {d.day}: ${d.revenue.toFixed(2)} ({d.units} units)
            </title>
          </circle>
        </g>
      ))}
    </svg>
  );
}
