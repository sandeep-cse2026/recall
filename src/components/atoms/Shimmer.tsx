"use client";

import type { CSSProperties, ReactNode } from "react";

/* ─────────────────────────────────────────────────────────
 * SHIMMER
 * Loading text that sweeps a soft highlight band across
 * the glyphs. The base color and size are inherited from
 * the surrounding ink tokens so it works in both themes.
 * ───────────────────────────────────────────────────────── */

const SHIMMER_KEYFRAMES = "text-shimmer";
const SHIMMER_KEYFRAME_CSS =
  `@keyframes ${SHIMMER_KEYFRAMES}{0%{background-position:220% 0}` +
  `100%{background-position:-220% 0}}`;

let injected = false;

function ensureShimmerKeyframes() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const style = document.createElement("style");
  style.textContent = SHIMMER_KEYFRAME_CSS;
  document.head.appendChild(style);
}

ensureShimmerKeyframes();

interface ShimmerProps {
  className?: string;
  children?: ReactNode;
}

export function Shimmer({ className = "", children }: ShimmerProps) {
  const style: CSSProperties = {
    backgroundImage: `linear-gradient(110deg,
      currentColor 0%,
      currentColor 38%,
      color-mix(in srgb, currentColor 30%, transparent) 50%,
      currentColor 62%,
      currentColor 100%)`,
    backgroundSize: "220% 100%",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    animation: `${SHIMMER_KEYFRAMES} 1.8s linear infinite`,
  };

  return (
    <span className={className} style={style}>
      {children}
    </span>
  );
}

export default Shimmer;