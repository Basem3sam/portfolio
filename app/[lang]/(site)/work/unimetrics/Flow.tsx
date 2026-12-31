"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const STEP_MS = 4000;

/**
 * The route of one number. The ring round the active step is the timer. It is
 * driven by one clock that only stops while the block is off screen or holds
 * keyboard focus, so scrolling under a resting cursor never freezes it.
 */
export default function Flow({ items }: { items: [string, string][] }) {
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(0);
  const [title, text] = items[at] ?? ["", ""];
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const count = items.length;

  useEffect(() => {
    const root = box.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = 0;
    let spent = 0;
    let seen = false;
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? false;
    });
    watch.observe(root);

    const tick = (now: number) => {
      const step = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (seen && !root.querySelector(":focus-visible")) spent += step;
      if (ring.current)
        ring.current.style.strokeDashoffset = String(Math.max(0, 1 - spent / STEP_MS));
      if (spent >= STEP_MS) setAt((n) => (n + 1) % count);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [at, turn, count]);

  return (
    <div
      ref={box}
      className="um-flow"
      data-wrap={at === 0}
      style={{ "--p": at / (items.length - 1), "--n": items.length } as CSSProperties}
    >
      <ol>
        {items.map(([name], i) => (
          <li key={name} className={i <= at ? "done" : undefined}>
            <button
              type="button"
              aria-current={i === at ? "step" : undefined}
              onClick={() => {
                setAt(i);
                setTurn((n) => n + 1);
              }}
            >
              <i>
                {i + 1}
                {i === at && (
                  <svg viewBox="0 0 52 52" aria-hidden="true">
                    <circle ref={ring} cx="26" cy="26" r="24" pathLength="1" />
                  </svg>
                )}
              </i>
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="um-flow-text" key={at}>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}
