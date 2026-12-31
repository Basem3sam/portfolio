import { cx } from "@/lib/cx";
import type { CSSProperties } from "react";
import GitHubProjects from "@/components/github/GitHubProjects";
import Icon, { type IconName } from "@/components/ui/Icon";
import Link from "next/link";
import WorkFilter from "@/components/work/WorkFilter";
import SectionHeader from "@/components/ui/SectionHeader";
import SitePreview, { Screenshot } from "@/components/ui/SitePreview";
import Spotlight from "@/components/ui/Spotlight";
import WorkDetails from "@/components/sections/WorkDetails";
import WorkScroll from "@/components/sections/WorkScroll";
import WorkStat from "@/components/sections/WorkStat";
import WorkTilt from "@/components/sections/WorkTilt";
import {
  GITHUB_URL,
  LARAVEL_REPO_URL,
  NEUROSCAN_REPO_URL,
  SMARTSIM_REPO_URL,
  PROJECT_INDEX,
  UNIMETRICS_HOST,
  UNIMETRICS_LOGIN_SHOT,
  TROSC_REPO_URL,
  TROSC_URL,
  ZABTHALAHAK_FRONTEND_REPO_URL,
  ZABTHALAHAK_URL,
} from "@/data/site";
import type { Dictionary } from "@/lib/dictionaries/en";
import type { Locale } from "@/lib/i18n";
import { SILK, SILK_VIEWBOX } from "@/lib/silk";
import "./Work.css";

type WorkProps = {
  dict: Dictionary["work"];
  github: Dictionary["github"];
  locale: Locale;
};

type Project = Dictionary["work"]["projects"][number];

type Stop = { label: string; note?: string; tag?: string; hot?: boolean; live?: boolean };

type ProjectLinks = {
  repo?: string;
  /** Several repositories, each with its own label (split frontend / backend). */
  repos?: { href: string; label: "viewFrontend" | "viewBackend" }[];
  live?: string;
  /** False when the site refuses outside visitors, so a screenshot would show that. */
  preview?: boolean;
  /** A system visitors cannot open: show this screenshot instead of a link. */
  shot?: { src: string; host: string };
};

const projectLinks: Record<string, ProjectLinks> = {
  trosc: { repo: TROSC_REPO_URL, live: TROSC_URL },
  zabthalahak: {
    live: ZABTHALAHAK_URL,
    repos: [{ href: ZABTHALAHAK_FRONTEND_REPO_URL, label: "viewFrontend" }],
  },
  unimetrics: { shot: { src: UNIMETRICS_LOGIN_SHOT, host: UNIMETRICS_HOST } },
  smartsim: { repo: SMARTSIM_REPO_URL },
  laravel: { repo: LARAVEL_REPO_URL },
  neuroscan: { repo: NEUROSCAN_REPO_URL },
};

const HOME_CARDS = 2;
const CASE_STUDIES = new Set(PROJECT_INDEX.filter((p) => p.caseStudy).map((p) => p.id));

/** One glyph per state, so the status reads at a glance without a badge. */
const statusIcons: Record<Project["status"], IconName> = {
  production: "activity",
  development: "gitBranch",
  complete: "checkCircle",
  academic: "layers",
  research: "code",
};

/**
 * Where the project stands: a small glyph and a word, set as plain text. Only
 * "In production" carries the status colour (colour means "this is live").
 */
function Status({ project, dict }: { project: Project; dict: Dictionary["work"] }) {
  const live = project.status === "production";
  return (
    <span className={`status status-${project.status}`}>
      <Icon name={statusIcons[project.status]} className="status-ico size-4" />
      <span className={live ? "text-status" : undefined}>{dict.status[project.status]}</span>
    </span>
  );
}

/** Who it was for and when, or how it came about: short facts, one per line. */
function Meta({ project }: { project: Project }) {
  const parts = [project.org, project.period, project.provenance].filter((part): part is string =>
    Boolean(part),
  );
  if (parts.length === 0) return null;
  return (
    <p className="meta">
      {parts.map((part) => (
        <span key={part}>{part}</span>
      ))}
    </p>
  );
}

/**
 * A request's route through the system, one stop per layer, on a rail. A bright
 * packet travels down it on a loop and each stop glows as it passes. Decorative:
 * every fact here is also in the description, so it is hidden from assistive tech.
 */
function Trace({ project }: { project: Project }) {
  const plate = project.plate;
  const stops: Stop[] = plate?.path ?? [];
  if (!plate || stops.length === 0) return null;

  return (
    <figure
      className="trace"
      aria-hidden="true"
      data-reveal
      style={{ "--n": stops.length } as CSSProperties}
    >
      <figcaption className="trace-head">
        <span className="trace-ping" />
        {plate.caption}
      </figcaption>
      <div className="trace-run">
        <span className="packet" />
        <ol className="trace-list">
          {stops.map((stop, index) => {
            const kind = stop.hot ? "hot" : stop.live ? "live" : undefined;
            return (
              <li key={stop.label} className={kind} style={{ "--i": index } as CSSProperties}>
                <span className="t-dot" />
                <span className="t-name">{stop.label}</span>
                {stop.note && <span className="t-note">{stop.note}</span>}
                {stop.tag && <span className="t-tag">{stop.tag}</span>}
              </li>
            );
          })}
        </ol>
      </div>
      {plate.foot && (
        <div className="trace-foot">
          {plate.foot.map((fact) => (
            <div key={fact.label}>
              <b>{fact.value}</b>
              <span>{fact.label}</span>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}

/**
 * A system made of parts, not a path: each part is a tile. Decorative, like
 * the trace.
 */
function Modules({ project }: { project: Project }) {
  const plate = project.plate;
  const parts: Stop[] = plate?.group ?? [];
  if (!plate || parts.length === 0) return null;

  return (
    <figure
      className="mods"
      aria-hidden="true"
      data-reveal
      style={{ "--n": parts.length } as CSSProperties}
    >
      <figcaption className="trace-head">
        <span className="trace-ping" />
        {plate.groupCaption ?? plate.caption}
      </figcaption>
      <ul>
        {parts.map((part, index) => (
          <li
            key={part.label}
            className={part.hot ? "hot" : undefined}
            style={{ "--i": index } as CSSProperties}
          >
            <span className="m-top">
              <b>{part.label}</b>
              {part.tag && <span className="m-tag">{part.tag}</span>}
            </span>
            {part.note && <span className="m-note">{part.note}</span>}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** A glyph per kind of part, chosen from the tag the data already carries. */
function nodeIcon(tag?: string): IconName {
  if (tag === "public") return "globe";
  if (tag === "private") return "lock";
  if (tag === "log") return "eye";
  return "box";
}

/**
 * A system with two faces and a shared core, drawn as one: the first two parts
 * (the surfaces people use) feed the remaining parts (the modules behind them)
 * through connecting lines along which a signal flows. Used where a project
 * has a live site, so its plate sits under the preview. Decorative: the same
 * facts are in the description.
 */
function SystemMap({ project }: { project: Project }) {
  const plate = project.plate;
  const parts: Stop[] = plate?.group ?? [];
  if (!plate || parts.length < 3) return <Modules project={project} />;

  const faces = parts.slice(0, 2);
  const core = parts.slice(2);

  const node = (part: Stop, index: number, base: number) => (
    <li
      key={part.label}
      className={cx("sm-node", part.hot && "hot")}
      style={{ "--i": index + base } as CSSProperties}
    >
      <span className="sm-row">
        <span className="sm-ico">
          <Icon name={nodeIcon(part.tag)} className="size-3.5" />
        </span>
        <b className="sm-name">{part.label}</b>
        {part.tag && <span className="sm-tag">{part.tag}</span>}
      </span>
      {part.note && <span className="sm-note">{part.note}</span>}
    </li>
  );

  return (
    <figure
      className="sysmap"
      aria-hidden="true"
      data-reveal
      style={{ "--n": core.length } as CSSProperties}
    >
      <ul className="sm-faces">{faces.map((part, index) => node(part, index, 0))}</ul>
      <div className="sm-join">
        {faces.map((part) => (
          <i key={part.label} />
        ))}
      </div>
      <div className="sm-stem">
        <i />
      </div>
      <div className="sm-rail">
        {core.map((part) => (
          <i key={part.label} />
        ))}
      </div>
      <ul className="sm-core">{core.map((part, index) => node(part, index, 2))}</ul>
    </figure>
  );
}

function TechList({ tech }: { tech: string[] }) {
  return (
    <ul className="stk" dir="ltr">
      {tech.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}

/** First sentence leads the card; the rest waits in the details sheet. */
function splitLead(text: string) {
  const match = /^(.+?[.!?؟])\s+([\s\S]*)$/.exec(text);
  return match ? { lead: match[1], rest: match[2] } : { lead: text, rest: "" };
}

function Details({
  rest,
  detail,
  label,
  title,
}: {
  rest: string;
  detail?: string;
  label: string;
  title: string;
}) {
  if (!rest && !detail) return null;
  return (
    <WorkDetails label={label} title={title}>
      {rest && <p>{rest}</p>}
      {detail && <p className="note">{detail}</p>}
    </WorkDetails>
  );
}

/** The link a whole card stretches over: the live site, else the repository. */
function cardHref(project: Project): string | undefined {
  const links = projectLinks[project.id] ?? {};
  return links.live ?? links.repo;
}

function ProjectActions({ project, dict }: { project: Project; dict: Dictionary["work"] }) {
  const links = projectLinks[project.id] ?? {};
  const items: { href: string; label: string; icon: IconName }[] = [];

  if (project.actions?.includes("repo") && links.repo) {
    items.push({ href: links.repo, label: dict.viewRepo, icon: "github" });
  }
  if (project.actions?.includes("repo")) {
    for (const repo of links.repos ?? []) {
      items.push({ href: repo.href, label: dict[repo.label], icon: "github" });
    }
  }
  if (project.actions?.includes("live") && links.live) {
    items.push({ href: links.live, label: dict.viewLive, icon: "externalLink" });
  }
  if (items.length === 0) return null;

  return (
    <div className="actions">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost"
          data-peek={item.icon === "externalLink" ? "" : undefined}
        >
          <Icon name={item.icon} className="size-4" />
          {item.label}
        </a>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The flagship                                                        */
/* ------------------------------------------------------------------ */

function Featured({
  project,
  dict,
  locale,
}: {
  project: Project;
  dict: Dictionary["work"];
  locale: Locale;
}) {
  const links = projectLinks[project.id] ?? {};
  const { lead, rest } = splitLead(project.description);

  return (
    <div
      className="feat-wrap"
      id={`p-${project.id}`}
      data-status={project.status}
      data-px
      data-pause
    >
      <Spotlight className="feat spotlight">
        <div className="feat-aurora" aria-hidden="true" />
        <div className="feat-rings" aria-hidden="true" />
        <div className="feat-grain" aria-hidden="true" />
        <svg
          className="feat-silk"
          viewBox={`0 0 ${SILK_VIEWBOX.w} ${SILK_VIEWBOX.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {SILK.map((s, i) => (
            <path
              key={i}
              d={s.d}
              className={`sk-${s.tone}`}
              fill="none"
              strokeWidth={s.width}
              strokeOpacity={s.opacity}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        <div className="feat-copy">
          <Status project={project} dict={dict} />
          <h3 className="feat-title">{project.title ?? project.name}</h3>
          <span className="slug">{project.name}</span>
          <Meta project={project} />
          <p className="desc">{lead}</p>
          <TechList tech={project.tech} />
          <div className="actions">
            <Link
              className="btn btn-primary"
              href={locale === "ar" ? `/ar/work/${project.id}` : `/work/${project.id}`}
            >
              {dict.caseStudy}
              <Icon name="arrowRight" className="size-4 rtl:rotate-180" />
            </Link>
            {links.repo && (
              <a
                className="btn btn-ghost"
                href={links.repo}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="github" className="size-4" />
                {dict.viewRepo}
              </a>
            )}
            {links.live && (
              <a
                className="btn btn-ghost"
                href={links.live}
                target="_blank"
                rel="noopener noreferrer"
                data-peek=""
              >
                <Icon name="externalLink" className="size-4" />
                {dict.viewLive}
              </a>
            )}
          </div>
          <div className="feat-more">
            <Details
              rest={rest}
              detail={project.detail}
              label={dict.projectDetails}
              title={project.title ?? project.name}
            />
          </div>
        </div>

        <WorkTilt className="feat-art">
          {links.shot && (
            <div className="depth depth-a">
              <div className="art-window">
                <Screenshot
                  {...links.shot}
                  alt={
                    locale === "ar"
                      ? "صفحة تسجيل الدخول في UniMetrics"
                      : "UniMetrics sign-in page (Arabic interface)"
                  }
                  note={locale === "ar" ? "دخول لمنسوبي الجامعة فقط" : "University accounts only"}
                />
              </div>
            </div>
          )}
          {links.live && links.preview !== false && (
            <div className="depth depth-a">
              <div className="art-window">
                <SitePreview url={links.live} label={dict.viewLive} />
              </div>
            </div>
          )}
          <div className="depth depth-b">
            <div className="art-trace">
              <Trace project={project} />
            </div>
          </div>
        </WorkTilt>

        {project.stats && (
          <dl className="facts" data-n={project.stats.length}>
            {project.stats.map((stat) => (
              <div key={stat.label} className="fact">
                <dt>{stat.label}</dt>
                <dd>
                  <WorkStat value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Spotlight>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The other projects                                                  */
/* ------------------------------------------------------------------ */

function Visual({ project, dict }: { project: Project; dict: Dictionary["work"] }) {
  const live = projectLinks[project.id]?.live;
  if (live) {
    return (
      <>
        <SitePreview url={live} label={dict.viewLive} />
        <SystemMap project={project} />
      </>
    );
  }
  return project.plate?.group ? <Modules project={project} /> : <Trace project={project} />;
}

function Card({
  project,
  dict,
  index,
}: {
  project: Project;
  dict: Dictionary["work"];
  index: number;
}) {
  const href = cardHref(project);
  const { lead, rest } = splitLead(project.description);

  return (
    <div
      className="card-wrap"
      id={`p-${project.id}`}
      data-status={project.status}
      data-reveal
      data-px
      data-pause
      data-project={project.id}
      style={{ "--c": index } as CSSProperties}
    >
      <Spotlight className={cx("card spotlight", href && "is-link")}>
        <div className="stage">
          <Visual project={project} dict={dict} />
        </div>

        <div className="card-main">
          <div className="card-head">
            <Status project={project} dict={dict} />
            {href && (
              <span className="go" aria-hidden="true">
                <Icon name="arrowRight" className="size-4 rtl:rotate-180" />
              </span>
            )}
          </div>
          <h3>
            {href ? (
              <a className="stretch" href={href} target="_blank" rel="noopener noreferrer">
                {project.name}
              </a>
            ) : (
              project.name
            )}
          </h3>
          <Meta project={project} />
          <p className="desc">{lead}</p>
          <TechList tech={project.tech} />
          <div className="card-bar">
            <ProjectActions project={project} dict={dict} />
            <Details
              rest={rest}
              detail={project.detail}
              label={dict.projectDetails}
              title={project.title ?? project.name}
            />
          </div>
        </div>
      </Spotlight>
    </div>
  );
}

export default function Work({ dict, github, locale, bare }: WorkProps & { bare?: boolean }) {
  // Projects with a case study page get the large treatment.
  const featured = dict.projects.filter((p) => CASE_STUDIES.has(p.id));
  const others = dict.projects.filter((p) => !CASE_STUDIES.has(p.id));
  // Home shows a taste (two case studies and two cards); /work shows everything.
  const rest = bare ? others : others.slice(0, HOME_CARDS);
  const hidden = others.length - rest.length;
  const kinds = [...new Set(dict.projects.map((p) => p.status))].map((key) => ({
    key,
    label: dict.status[key as keyof typeof dict.status],
    count: dict.projects.filter((p) => p.status === key).length,
    icon: statusIcons[key as Project["status"]],
  }));

  return (
    <section id="work" className="sec sec-wash">
      <WorkScroll />
      {bare ? null : <SectionHeader number="01" title={dict.title} lead={dict.lead} />}

      {bare ? (
        <WorkFilter
          kinds={kinds}
          copy={
            locale === "ar"
              ? {
                  all: "الكل",
                  label: "صفِّ حسب الحالة",
                  showing: "المعروض",
                  of: "من",
                  clear: "إلغاء التصفية",
                }
              : {
                  all: "All",
                  label: "Filter by status",
                  showing: "Showing",
                  of: "of",
                  clear: "Clear filter",
                }
          }
        >
          {featured.map((project) => (
            <Featured key={project.id} project={project} dict={dict} locale={locale} />
          ))}

          <div className="cards">
            {rest.map((project, index) => (
              <Card key={project.id} project={project} dict={dict} index={index} />
            ))}
          </div>
        </WorkFilter>
      ) : (
        <>
          {featured.map((project) => (
            <Featured key={project.id} project={project} dict={dict} locale={locale} />
          ))}

          <div className="cards">
            {rest.map((project, index) => (
              <Card key={project.id} project={project} dict={dict} index={index} />
            ))}
          </div>
        </>
      )}

      {hidden > 0 ? (
        <div className="work-next">
          <ul className="work-next-names">
            {others.slice(HOME_CARDS).map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
          <Link className="work-next-btn" href={locale === "ar" ? "/ar/work" : "/work"}>
            {locale === "ar" ? `شاهد ${hidden} مشاريع أخرى` : `See ${hidden} more projects`}
            <span aria-hidden="true">
              <Icon name="arrowRight" className="size-4 rtl:rotate-180" />
            </span>
          </Link>
        </div>
      ) : null}

      {bare ? null : (
        <div className="live-block print:hidden">
          <div className="live-head">
            <h3 className="live-lbl">{dict.liveLabel}</h3>
            <a className="live-link" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              <span>{dict.viewProfile}</span>
              <Icon name="arrowRight" className="size-4 rtl:rotate-180" />
            </a>
          </div>
          <GitHubProjects locale={locale} dict={github} />
        </div>
      )}
    </section>
  );
}
