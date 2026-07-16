import { useState } from "react";

/**
 * Product image that never shows a broken-image / alt-text state.
 * If the src is missing or fails to load, it renders a clean gradient
 * placeholder with the product's initial instead.
 */
export default function ProductImage({
  src,
  alt,
  className = "",
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const ok = src && !failed;

  if (ok) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-2 via-surface to-brand-600/15">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-600/20 text-2xl font-black text-brand-200">
        {alt.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}
