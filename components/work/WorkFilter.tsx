"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import Icon, { type IconName } from "@/components/ui/Icon";
import { scrollToImmediate, scrollToPosition } from "@/lib/scroll";
import { WORK_RESTORE_KEY, WORK_RETURN_KEY } from "@/lib/work";

/** Room left above a card for the floating navbar. */
const CLEARANCE = 96;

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

  useLayoutEffect(() => {
    const box = rail.current;
    if (!box) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on) return;
      setThumb({
        width: on.offsetWidth,
        height: on.offsetHeight,
        translate: `${on.offsetLeft}px ${on.offsetTop}px`,
      });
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

  // Everything that brings a reader to this page, or moves them around it:
  // first load, links (index, navbar, footer, palette), back and forward.
  useEffect(() => {
    const path = window.location.pathname;
    const valid = (key: string | null) => (key && kinds.some((k) => k.key === key) ? key : "");
    let timer = 0;

    const card = (hash: string) =>
      hash.startsWith("#p-") ? document.getElementById(hash.slice(1)) : null;

    // Waits a beat so the palette or mobile menu can release the page first.
    const later = (move: () => void) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(move, 80);
    };
    const goTo = (el: HTMLElement) =>
      scrollToPosition(Math.max(0, el.getBoundingClientRect().top + window.scrollY - CLEARANCE));

    // A project that the current filter hides clears the filter.
    const reveal = (el: HTMLElement) => {
      if (el.offsetParent !== null) return;
      flushSync(() => setType(""));
      const url = new URL(window.location.href);
      url.searchParams.delete("type");
      window.history.replaceState(window.history.state, "", url);
    };

    // First load. A link to a project wins over a filter that would hide it.
    let asked = valid(new URLSearchParams(window.location.search).get("type"));
    const target = card(window.location.hash);
    if (target && asked && target.dataset.status !== asked) {
      asked = "";
      const url = new URL(window.location.href);
      url.searchParams.delete("type");
      window.history.replaceState(window.history.state, "", url);
    }
    // In a microtask: React cannot flush from inside an effect.
    queueMicrotask(() => flushSync(() => setType(asked)));
    // ScrollManager only reacts to a change of path, so a filtered-out card it
    // could not measure is scrolled to from here.
    // The page can still be reset to the top while it settles (a language switch
    // rebuilds the whole layout), so the landing is checked again, until the
    // reader moves on their own.
    const checks: number[] = [];
    const stopChecks = () => checks.forEach((id) => window.clearTimeout(id));
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    inputs.forEach((name) => window.addEventListener(name, stopChecks, { passive: true }));
    if (target) {
      [80, 900, 1600].forEach((delay) =>
        checks.push(
          window.setTimeout(() => {
            const top = target.getBoundingClientRect().top;
            if (Math.abs(top - CLEARANCE) > 24) scrollToImmediate(window.scrollY + top - CLEARANCE);
          }, delay),
        ),
      );
    }

    // "Back to work" from a case study.
    let restore: string | null = null;
    try {
      restore = sessionStorage.getItem(WORK_RESTORE_KEY);
    } catch {
      /* no storage */
    }
    if (restore !== null) {
      const y = Number(restore);
      later(() => {
        sessionStorage.removeItem(WORK_RESTORE_KEY);
        scrollToImmediate(y);
      });
    }

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = (event.target as Element).closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return;

      // Leaving for a case study: remember the filter and the place.
      if (/\/work\/[^/]+$/.test(url.pathname)) {
        try {
          sessionStorage.setItem(
            WORK_RETURN_KEY,
            JSON.stringify({ path: path + window.location.search, y: window.scrollY }),
          );
        } catch {
          /* no storage */
        }
        return;
      }
      if (url.pathname !== path) return;

      const el = card(url.hash);
      if (el) {
        event.preventDefault();
        reveal(el);
        // Keep the place being left, so Back returns to it.
        window.history.replaceState({ ...window.history.state, wkY: window.scrollY }, "");
        const next = new URL(window.location.href);
        next.hash = url.hash;
        window.history.pushState({ ...window.history.state, wkY: undefined }, "", next);
        later(() => goTo(el));
        return;
      }
      // "Work" while already on Work: start over at the top with everything.
      if (!url.search && !link.getAttribute("href")?.includes("#")) {
        event.preventDefault();
        flushSync(() => setType(""));
        window.history.replaceState({ ...window.history.state, wkY: undefined }, "", path);
        later(() => scrollToPosition(0));
      }
    };

    const onPop = (event: PopStateEvent) => {
      if (window.location.pathname !== path) return;
      flushSync(() => setType(valid(new URLSearchParams(window.location.search).get("type"))));
      const y: unknown = event.state?.wkY;
      const el = card(window.location.hash);
      if (typeof y === "number") later(() => scrollToImmediate(y));
      else if (el) later(() => goTo(el));
    };

    // An address typed or edited by hand.
    const onHash = () => {
      const el = card(window.location.hash);
      if (!el) return;
      reveal(el);
      later(() => goTo(el));
    };

    // On window, in the capture phase: ahead of the router's own link handling.
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.clearTimeout(timer);
      stopChecks();
      inputs.forEach((name) => window.removeEventListener(name, stopChecks));
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
    };
  }, [kinds]);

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
        <div
          ref={rail}
          className="wk-rail"
          role="group"
          aria-labelledby="wk-filter-label"
          data-ready={thumb ? "" : undefined}
        >
          <span className="wk-thumb" style={thumb} aria-hidden="true" />
          {options.map((k) => (
            <button
              key={k.key}
              type="button"
              aria-pressed={type === k.key}
              onClick={() => pick(k.key)}
            >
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
