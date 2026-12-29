"use client";

import { useEffect, useState } from "react";

export type WorkRow = {
  id: string;
  name: string;
  status: string;
  statusLabel: string;
  provenance?: string;
  description?: string;
  detail?: string;
  tech?: string[];
  links: { href: string; label: string }[];
};

/** The other projects as rows that open, filtered by status. The filter lives in ?type=. */
export default function WorkList({ rows, all }: { rows: WorkRow[]; all: string }) {
  const [type, setType] = useState("");
  const kinds = [...new Map(rows.map((r) => [r.status, r.statusLabel]))];

  useEffect(() => {
    setType(new URLSearchParams(window.location.search).get("type") ?? "");
  }, []);

  const pick = (next: string) => {
    setType(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("type", next);
    else url.searchParams.delete("type");
    window.history.replaceState(window.history.state, "", url);
  };

  const active = kinds.some(([k]) => k === type) ? type : "";

  return (
    <>
      <div className="wk-filter" role="group">
        {[["", all] as const, ...kinds].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={active === key} onClick={() => pick(key)}>
            {label}
          </button>
        ))}
      </div>
      <ul className="wk-rows">
        {rows
          .filter((r) => !active || r.status === active)
          .map((r) => (
            <li key={r.id}>
              <details>
                <summary>
                  <strong>{r.name}</strong>
                  <span>{r.provenance}</span>
                  <span className="wk-state">{r.statusLabel}</span>
                </summary>
                <div className="wk-body">
                  <p>{r.description}</p>
                  {r.detail ? <p>{r.detail}</p> : null}
                  <p className="wk-tech" dir="ltr">
                    {r.tech?.join(" · ")}
                  </p>
                  {r.links.map((l) => (
                    <a key={l.href} className="btn btn-ghost" href={l.href} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  ))}
                </div>
              </details>
            </li>
          ))}
      </ul>
    </>
  );
}
