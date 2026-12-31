"use client";

import { useState } from "react";

const ROLES = ["ORG_USER", "ADMIN", "SUPER_ADMIN"] as const;
type Role = (typeof ROLES)[number];

const ALL: readonly Role[] = ROLES;
const ADMINS: readonly Role[] = ["ADMIN", "SUPER_ADMIN"];
const SUPER: readonly Role[] = ["SUPER_ADMIN"];

/** A curated slice of the real routes. Nothing is sent from this page. */
const ROUTES = [
  ["PUT", "/submissions", ALL, "Save an entry as a draft", "حفظ الإدخال كمسودة"],
  ["POST", "/submissions/:id/submit", ALL, "Send it for review", "إرساله للمراجعة"],
  ["POST", "/submissions/import", ALL, "Preview an Excel import", "معاينة استيراد Excel"],
  [
    "GET",
    "/submissions/review-inbox",
    ADMINS,
    "Entries waiting for review",
    "الإدخالات بانتظار المراجعة",
  ],
  ["POST", "/submissions/:id/approve", ADMINS, "Approve an entry", "اعتماد إدخال"],
  ["GET", "/analytics/overview", ADMINS, "University overview", "نظرة عامة على الجامعة"],
  ["GET", "/results/mine", ALL, "Own organization's results", "نتائج الجهة نفسها"],
  [
    "PUT",
    "/results/:indicatorId/override",
    ADMINS,
    "Override a result, with a reason",
    "تعديل نتيجة مع ذكر السبب",
  ],
  ["GET", "/reports/excel", ALL, "Export to Excel", "تصدير Excel"],
  ["POST", "/indicators", SUPER, "Define a new indicator", "تعريف مؤشر جديد"],
  ["POST", "/periods/:id/reopen", SUPER, "Reopen a closed period", "إعادة فتح فترة مغلقة"],
] as const;

/** Request and success response per route, in ROUTES order. Shapes follow the backend DTOs; values are made up. */
const view = (status: string) => `{
  "id": 41,
  "indicatorId": 7,
  "organizationId": 2,
  "periodId": 3,
  "status": "${status}",
  "isComplete": true,
  "computedValue": "0.8500",
  …
}`;
const EXAMPLES: [string, string][] = [
  [
    `{\n  "indicatorId": 7,\n  "periodId": 3,\n  "values": [\n    { "key": "numerator", "value": 170 },\n    { "key": "denominator", "value": 200 }\n  ]\n}`,
    view("DRAFT"),
  ],
  ["Path: id = 41", view("SUBMITTED")],
  [
    "Query: periodId=3\nBody: multipart/form-data\n  file = entries.xlsx",
    `{\n  "valid": true,\n  "periodId": 3,\n  "organizationId": 2,\n  "totalRows": 12,\n  "errorCount": 0,\n  "items": [ … ],\n  "errors": []\n}`,
  ],
  ["Query: period=3", `{\n  "items": [ … ],\n  "counts": { … }\n}`],
  ["Path: id = 41", view("APPROVED")],
  [
    "Query: periodId=3",
    `{\n  "overall": { …, "trend": { … } },\n  "tier": { … },\n  "pillars": [ … ]\n}`,
  ],
  [
    "Query: periodId=3",
    `{\n  "periodId": 3,\n  "periodStatus": "OPEN",\n  "organizationId": 2,\n  "fromSnapshot": false,\n  "indicators": [ … ]\n}`,
  ],
  [
    `{\n  "periodId": 3,\n  "value": "0.82",\n  "reason": "Corrected after audit"\n}`,
    `{\n  "indicatorId": 7,\n  "periodId": 3,\n  "value": "0.82",\n  "reason": "Corrected after audit",\n  "enteredById": 5,\n  "updatedAt": "…"\n}`,
  ],
  ["Query: period and report options", "Binary .xlsx file"],
  [
    `{\n  "standardId": 4,\n  "code": "EX-1",\n  "nameAr": "مؤشر تجريبي",\n  …\n}`,
    `{\n  "id": 93,\n  "standardId": 4,\n  "code": "EX-1",\n  …\n}`,
  ],
  [
    `{\n  "reason": "Late data from a faculty"\n}`,
    `{\n  "id": 3,\n  "academicYear": 2026,\n  "status": "OPEN",\n  …\n}`,
  ],
];

export default function Explorer({ lang }: { lang: "en" | "ar" }) {
  const ar = lang === "ar";
  const t = (e: string, a: string) => (ar ? a : e);
  const [role, setRole] = useState<Role>("ORG_USER");
  const [picked, setPicked] = useState(0);
  // Counts requests to run; the result hides briefly, then always comes back.
  const names: Record<Role, string> = {
    ORG_USER: t("Organization user", "مستخدم الجهة"),
    ADMIN: t("Admin", "المدير"),
    SUPER_ADMIN: t("Super admin", "المدير العام"),
  };
  const groups = [
    { access: "public", size: 3, label: t("Every role", "كل الأدوار") },
    { access: "protected", size: 2, label: t("Admins", "المديرون") },
    { access: "admin", size: 1, label: t("Super admin only", "المدير العام فقط") },
  ];
  const [method, path, roles, en, arabic] = ROUTES[picked];
  const allowed = roles.includes(role);
  const group = groups.find((g) => g.size === roles.length) ?? groups[0];
  const [request, response] = EXAMPLES[picked] ?? ["", ""];
  const denied = `{\n  "code": "FORBIDDEN",\n  "message": "You do not have permission to access this resource"\n}`;

  return (
    <>
      <div className="um-roles" role="group" aria-label={t("View access as", "اعرض صلاحيات دور")}>
        {ROLES.map((r) => (
          <button key={r} type="button" aria-pressed={r === role} onClick={() => setRole(r)}>
            {names[r]}
          </button>
        ))}
      </div>
      <div className="explorer">
        <div className="ex-pick">
          <select
            aria-label={t("Endpoint", "المسار")}
            value={picked}
            onChange={(e) => setPicked(Number(e.target.value))}
          >
            {ROUTES.map(([m, p], i) => (
              <option key={m + p} value={i}>
                {m} {p}
              </option>
            ))}
          </select>
        </div>
        <div className="ex-list">
          {groups.map((g) => (
            <div key={g.access} className="ex-group" data-access={g.access}>
              <p className="ex-grp">
                <span>{g.label}</span>
                <b>{ROUTES.filter((x) => x[2].length === g.size).length}</b>
              </p>
              {ROUTES.map(([m, p, who], i) =>
                who.length === g.size ? (
                  <button
                    key={m + p}
                    type="button"
                    aria-pressed={i === picked}
                    onClick={() => setPicked(i)}
                  >
                    <span className="verb" data-m={m}>
                      {m}
                    </span>
                    <span className="ex-path">{p}</span>
                  </button>
                ) : null,
              )}
            </div>
          ))}
        </div>
        <div className="ex-main">
          <p className="um-ref">
            {t(
              "Access reference, not a live API client. Nothing is sent, and the values are examples.",
              "مرجع لصلاحيات المسارات وليس أداة طلبات حية. لا يُرسل شيء، والقيم للتوضيح.",
            )}
          </p>
          <div className="ex-bar">
            <span className="code">
              <span className="verb" data-m={method}>
                {method}
              </span>
              <span className="ex-url">/api/v1{path}</span>
            </span>
          </div>
          <p className="um-what">{ar ? arabic : en}</p>
          <ul className="um-access" role="status">
            {ROLES.map((r) => (
              <li key={r} data-ok={roles.includes(r)} aria-current={r === role}>
                <span aria-hidden="true">{roles.includes(r) ? "✓" : "✕"}</span>
                {names[r]}
                <small className="sr-only">
                  {roles.includes(r) ? t("allowed", "مسموح") : t("not allowed", "ممنوع")}
                </small>
              </li>
            ))}
          </ul>
          <div className="um-io">
            <figure>
              <figcaption>{t("Example request", "مثال للطلب")}</figcaption>
              <pre dir="ltr">{request}</pre>
            </figure>
            <figure data-denied={!allowed}>
              <figcaption>
                {allowed
                  ? t("Example response", "مثال للاستجابة")
                  : t("Response for this role: 403", "استجابة هذا الدور: 403")}
              </figcaption>
              <pre dir="ltr">{allowed ? response : denied}</pre>
            </figure>
          </div>
        </div>
      </div>
    </>
  );
}
