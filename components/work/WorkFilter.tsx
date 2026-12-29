"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Icon, { type IconName } from "@/components/ui/Icon";

type Kind = { key: string; label: string; count: number; icon: IconName };

type Copy = { all: string; label: string; showing: string; of: string; clear: string };

/** Status filter over the server-rendered cards. The choice lives in ?type=. */
export default function WorkFilter({
  kinds,
  copy,
  children,
}: {
  kinds: Kind[];
  copy: Copy;
  children: ReactNode;
}) {
  const [type, setType] = useState("");
  // Flips on every pick so the entrance animation starts again.
  const [run, setRun] = useState<"a" | "b" | undefined>();
  // Where the sliding highlight sits, measured from the pressed button.
  const [thumb, setThumb] = useState<CSSProperties>();
  const rail = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  // The small dock at the bottom: there while the list is being read and the
  // full panel is out of sight.
  const [docked, setDocked] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const total = kinds.reduce((n, k) => n + k.count, 0);
  const shown = type ? (kinds.find((k) => k.key === type)?.count ?? total) : total;
  const options = [{ key: "", label: copy.all, count: total, icon: "box" as IconName }, ...kinds];
  const current = options.find((o) => o.key === type) ?? options[0];

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("type") ?? "";
    if (kinds.some((k) => k.key === asked)) setType(asked);
  }, [kinds]);

  useLayoutEffect(() => {
    const box = rail.current;
    if (!box) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on) return;
      setThumb({ width: on.offsetWidth, height: on.offsetHeight, translate: `${on.offsetLeft}px ${on.offsetTop}px` });
      // On narrow screens the rail scrolls sideways: keep the choice in view.
      const a = on.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (a.left < b.left) box.scrollBy({ left: a.left - b.left - 8 });
      else if (a.right > b.right) box.scrollBy({ left: a.right - b.right + 8 });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(box);
    box.querySelectorAll("button").forEach((button) => watch.observe(button));
    return () => watch.disconnect();
  }, [type]);

  useEffect(() => {
    const check = () => {
      if (!panel.current || !end.current) return;
      const on =
        panel.current.getBoundingClientRect().bottom < 80 &&
        end.current.getBoundingClientRect().top > window.innerHeight * 0.6;
      setDocked(on);
      if (!on) setOpen(false);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  // A jump to a project must find its card, so a filter that hides it is cleared.
  // Links are caught on click, before the smooth scroll measures the target:
  // that scroll does not fire hashchange, and neither does a repeated click.
  useEffect(() => {
    const reveal = (hash: string) => {
      if (!hash.startsWith("#p-")) return;
      const card = document.getElementById(hash.slice(1));
      if (!card || card.offsetParent !== null) return;
      flushSync(() => setType(""));
      const url = new URL(window.location.href);
      url.searchParams.delete("type");
      window.history.replaceState(window.history.state, "", url);
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href*='#p-']");
      if (link instanceof HTMLAnchorElement) reveal(link.hash);
    };
    const onHash = () => {
      reveal(window.location.hash);
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  const pick = (next: string) => {
    if (next === type) return;
    flushSync(() => {
      setType(next);
      setRun((r) => (r === "a" ? "b" : "a"));
    });
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("type", next);
    else url.searchParams.delete("type");
    window.history.replaceState(window.history.state, "", url);
    // Picked from the dock further down: go back to the first result.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };

  return (
    <>
      <div ref={top} className="wk-top-mark" aria-hidden="true" />
      <div ref={panel} className="wk-filter" data-filtered={type ? "" : undefined}>
        <div className="wk-filter-head">
          <span className="wk-filter-title" id="wk-filter-label">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            {copy.label}
          </span>
          <span className="wk-filter-count" role="status">
            {copy.showing} <b key={shown}>{shown}</b> {copy.of} {total}
          </span>
          {type ? (
            <button type="button" className="wk-filter-clear" onClick={() => pick("")}>
              {copy.clear} <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>
        <div ref={rail} className="wk-rail" role="group" aria-labelledby="wk-filter-label" data-ready={thumb ? "" : undefined}>
          <span className="wk-thumb" style={thumb} aria-hidden="true" />
          {options.map((k) => (
            <button key={k.key} type="button" aria-pressed={type === k.key} onClick={() => pick(k.key)}>
              <Icon name={k.icon} className="size-4" />
              {k.label} <b>{k.count}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="wk-shown" data-type={type} data-run={run}>
        {children}
      </div>
      <div ref={end} aria-hidden="true" />
      <div
        className="wk-dock"
        data-on={docked ? "" : undefined}
        data-open={open ? "" : undefined}
        data-filtered={type ? "" : undefined}
        inert={!docked}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        <div className="wk-dock-menu" id="wk-dock-menu" role="group" aria-label={copy.label}>
          <div>
            {options.map((k) => (
              <button
                key={k.key}
                type="button"
                aria-pressed={type === k.key}
                onClick={() => {
                  setOpen(false);
                  pick(k.key);
                }}
              >
                <Icon name={k.icon} className="size-4" />
                {k.label} <b>{k.count}</b>
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="wk-dock-btn"
          aria-expanded={open}
          aria-controls="wk-dock-menu"
          onClick={(e) => {
            // A mouse has already opened it by hovering; touch and keys toggle.
            const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
            setOpen((o) => mouse || !o);
          }}
        >
          <Icon name={current.icon} className="size-4" />
          <span>
            <small>{copy.label}</small>
            {current.label}
          </span>
          <b>
            {shown}/{total}
          </b>
        </button>
      </div>
    </>
  );
}
