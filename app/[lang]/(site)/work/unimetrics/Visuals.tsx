"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Items = [title: string, text: string][];
const at = (i: number) => ({ "--i": i }) as CSSProperties;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* One drawing per problem: scattered sources, a locked value, a blocked export. */
function Pain({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 160 90" aria-hidden="true" className={`um-pain p${kind}`}>
      {kind === 0 &&
        range(30).map((i) => (
          <circle
            key={i}
            cx={12 + ((i * 53) % 137)}
            cy={10 + ((i * 31) % 71)}
            r="3.5"
            style={at(i)}
          />
        ))}
      {kind === 1 && (
        <g className="shake">
          <rect x="52" y="40" width="56" height="40" rx="6" />
          <path d="M64 40V28a16 16 0 0 1 32 0v12" />
          <path d="M80 55v10" />
        </g>
      )}
      {kind === 2 && (
        <>
          <path d="M34 8h36l16 16v58H34z M70 8v16h16" />
          <path className="go" d="M76 52h50 m-10-10 10 10-10 10" />
          <path className="no" d="M108 34l24 36" />
        </>
      )}
    </svg>
  );
}

export function Why({ items }: { items: Items }) {
  return (
    <ul className="um-why" data-reveal>
      {items.map(([title, text], i) => (
        <li key={title}>
          <Pain kind={i} />
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

/* The section pins while you scroll, and each third of the way is the next role. */
export function Reach({ items, head, hint }: { items: Items; head: ReactNode; hint: string }) {
  const [role, setRole] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const measure = () => {
    const box = track.current;
    const pin = stage.current;
    if (!box || !pin || getComputedStyle(pin).position !== "sticky") return null;
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    return {
      start: box.getBoundingClientRect().top - top,
      span: box.offsetHeight - pin.offsetHeight,
    };
  };

  useEffect(() => {
    const onScroll = () => {
      const m = measure();
      if (!m || m.span <= 0) return;
      const p = Math.min(0.999, Math.max(0, -m.start / m.span));
      track.current?.style.setProperty("--p", String(p * items.length));
      setRole(Math.floor(p * items.length));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items.length]);

  const go = (i: number) => {
    const m = measure();
    if (m)
      window.scrollTo({
        top: window.scrollY + m.start + (m.span * (i + 0.5)) / items.length,
        behavior: "smooth",
      });
    else setRole(i);
  };

  return (
    <div className="um-track" ref={track}>
      <div className="um-stage" ref={stage}>
        {head}
        <div className="um-reach" data-role={role}>
          <ul>
            {items.map(([title, text], i) => (
              <li key={title}>
                <button type="button" aria-pressed={role === i} onClick={() => go(i)} style={at(i)}>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="um-orgs" aria-hidden="true">
            {range(30).map((i) => (
              <i
                key={i}
                className={role > 0 || i === 8 ? "on" : undefined}
                style={at((i % 6) + Math.floor(i / 6))}
              />
            ))}
          </div>
        </div>
        <p className="um-hint">{hint}</p>
      </div>
    </div>
  );
}

export function Rules({ items }: { items: Items }) {
  return (
    <ul className="um-rules" data-reveal>
      {items.map(([title, text], i) => (
        <li key={title}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path
              pathLength="1"
              d={
                [
                  "M24 6 42 15 24 24 6 15z M6 24l18 9 18-9 M6 33l18 9 18-9",
                  "M8 6v36 M40 6v36 M24 4v40 M14 24h4 M30 24h4",
                  "M8 10a4 4 0 1 0 .1 0 M12 14l12 10 M24 24a4 4 0 1 0 .1 0 M28 28l10 8 M32 38l4 4 8-10",
                  "M8 16h14 M15 9v14 M28 16h14 M8 34h14 M28 30h14 M28 38h14",
                ][i]
              }
            />
          </svg>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

/* The system as it runs: interface, API, database, with delivery underneath. */
export function Stack({ items }: { items: Items }) {
  const [api, sessions, ui, delivery] = items;
  const node = (name: string, item?: Items[number]) => (
    <div className="um-node">
      <strong dir="ltr">{name}</strong>
      <p>{item?.[1]}</p>
    </div>
  );
  const link = (label: string) => (
    <div className="um-link">
      <span dir="ltr">{label}</span>
    </div>
  );
  return (
    <div className="um-arch" data-reveal>
      {node("React", ui)}
      {link("httpOnly cookie")}
      {node("NestJS", api)}
      {link("Prisma")}
      <div className="um-node">
        <strong dir="ltr">PostgreSQL</strong>
        <p dir="ltr">PostgreSQL 16 · 29 data models</p>
      </div>
      {[sessions, delivery].map((item) => (
        <div className="um-band" key={item?.[0]}>
          <h3>{item?.[0]}</h3>
          <p>{item?.[1]}</p>
        </div>
      ))}
    </div>
  );
}
