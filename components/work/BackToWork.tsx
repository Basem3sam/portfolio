"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { WORK_RESTORE_KEY, WORK_RETURN_KEY, workHref } from "@/lib/work";

/**
 * A case study's way back. Readers who came from /work return to the same
 * filter and position; everyone else gets the top of /work.
 */
export default function BackToWork({ locale, children }: { locale: Locale; children: ReactNode }) {
  const base = workHref(locale);
  // The link itself carries the filter, so the usual page transition takes it there.
  const [from, setFrom] = useState<{ path: string; y: number }>();

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(WORK_RETURN_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable in the browser
      if (saved && String(saved.path).split("?")[0] === base) setFrom(saved);
    } catch {
      /* no storage: the plain link does the job */
    }
  }, [base]);

  return (
    <Link
      href={from?.path ?? base}
      className="back"
      onClick={(event) => {
        if (!from || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        try {
          sessionStorage.setItem(WORK_RESTORE_KEY, String(from.y));
        } catch {
          /* no storage */
        }
      }}
    >
      {children}
    </Link>
  );
}
