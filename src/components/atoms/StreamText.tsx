"use client";

import { useEffect, useRef, useState } from "react";

/* ─────────────────────────────────────────────────────────
 * STREAM TEXT
 * Reveals `text` character-by-character with a blinking
 * caret, calling onProgress as its width grows (so the
 * parent can nudge layout) and onDone when finished.
 * ───────────────────────────────────────────────────────── */

const CARET_KEYFRAMES = "stream-caret-blink";
const CARET_KEYFRAME_CSS =
  `@keyframes ${CARET_KEYFRAMES}{0%,100%{opacity:1}50%{opacity:0}}`;

let injected = false;

function ensureCaretKeyframes() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const style = document.createElement("style");
  style.textContent = CARET_KEYFRAME_CSS;
  document.head.appendChild(style);
}

ensureCaretKeyframes();

interface StreamTextProps {
  text: string;
  charMs?: number;
  onProgress?: () => void;
  onDone?: () => void;
}

export function StreamText({
  text,
  charMs = 16,
  onProgress,
  onDone,
}: StreamTextProps) {
  const [count, setCount] = useState(0);
  const progressRef = useRef(onProgress);
  const doneRef = useRef(onDone);
  progressRef.current = onProgress;
  doneRef.current = onDone;

  // Restart whenever the target text changes
  useEffect(() => {
    setCount(0);
  }, [text]);

  useEffect(() => {
    if (count >= text.length) {
      doneRef.current?.();
      return;
    }
    const timer = window.setTimeout(() => {
      setCount((value) => Math.min(value + 1, text.length));
      progressRef.current?.();
    }, charMs);
    return () => window.clearTimeout(timer);
  }, [count, text, charMs]);

  const typing = count < text.length;

  return (
    <>
      {text.slice(0, count)}
      <span
        aria-hidden="true"
        className="ml-px inline-block w-px shrink-0 rounded-full bg-ink align-baseline"
        style={{
          height: "1.05em",
          transform: "translateY(0.12em)",
          opacity: typing ? 1 : 0,
          animation: typing ? `${CARET_KEYFRAMES} 700ms step-end infinite` : undefined,
        }}
      />
    </>
  );
}

export default StreamText;