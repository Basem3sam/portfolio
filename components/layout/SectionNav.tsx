"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import "./SectionNav.css";

/** Side rail on every site page: where you are, and a jump to any titled section. */
export default function SectionNav({ label }: { label: string }) {
  const pathname = usePathname();
  const [items, setItems] = useState<{ name: string; el: HTMLElement }[]>([]);
  const [now, setNow] = useState(-1);

  useEffect(() => {
    let frame = 0;
    const found = () =>
      [...document.querySelectorAll<HTMLElement>("main section")]
        .filter((s) => !s.parentElement?.closest("main section"))
        .flatMap((el) => {
          const name = el.querySelector("h2")?.textContent?.trim();
          return name ? [{ name, el }] : [];
        });

    let list: { name: string; el: HTMLElement }[] = [];
    // The active section is the last one whose top has passed the middle of the screen.
    const update = () => {
      frame = 0;
      setNow(
        list.reduce(
          (last, s, i) => (s.el.getBoundingClientRect().top < window.innerHeight / 2 ? i : last),
          -1,
        ),
      );
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(() => {
      list = found();
      setItems(list);
      update();
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  if (items.length < 2) return null;

  return (
    <nav className="sec-rail" data-on={now >= 0} aria-label={label}>
      {items.map((s, i) => (
        <button
          key={s.name}
          type="button"
          aria-current={i === now ? "true" : undefined}
          onClick={() => s.el.scrollIntoView({ behavior: "smooth" })}
        >
          <span>{s.name}</span>
        </button>
      ))}
    </nav>
  );
}
