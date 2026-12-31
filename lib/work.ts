/**
 * The one place that says where "Work" lives. Every link called Work, in the
 * navbar, footer and command palette, is built from here.
 */
import type { Locale } from "@/lib/i18n";

export function workHref(locale: Locale, projectId?: string) {
  const base = locale === "ar" ? "/ar/work" : "/work";
  return projectId ? `${base}#p-${projectId}` : base;
}

/** Where the reader was on /work before opening a case study (sessionStorage). */
export const WORK_RETURN_KEY = "wk-return";
/** Set by "Back to work": the scroll position /work should open at. */
export const WORK_RESTORE_KEY = "wk-restore";
