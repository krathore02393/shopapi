export default function Stars({
  rating,
  size = "sm",
  onRate,
}: {
  rating: number;
  size?: "sm" | "lg";
  onRate?: (value: number) => void;
}) {
  const px = size === "lg" ? "text-2xl" : "text-sm";
  return (
    <div className={`inline-flex ${px} ${onRate ? "cursor-pointer" : ""}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          onClick={onRate ? () => onRate(n) : undefined}
          className={
            n <= Math.round(rating) ? "text-amber-400" : "text-line"
          }
          role={onRate ? "button" : undefined}
          aria-label={onRate ? `Rate ${n} stars` : undefined}
        >
          ★
        </span>
      ))}
    </div>
  );
}
