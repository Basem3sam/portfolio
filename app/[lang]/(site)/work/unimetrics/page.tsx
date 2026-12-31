import type { Metadata } from "next";
import BackToWork from "@/components/work/BackToWork";
import { notFound } from "next/navigation";
import TideCanvas from "@/components/sections/TideCanvas";
import WorkKpis from "@/components/sections/WorkPlates";
import CountUp from "@/components/ui/CountUp";
import Icon from "@/components/ui/Icon";
import SectionHeader from "@/components/ui/SectionHeader";
import { Screenshot } from "@/components/ui/SitePreview";
import {
  SHOW_UNIMETRICS,
  UNIMETRICS_HOST,
  UNIMETRICS_LOGIN_SHOT,
  UNIMETRICS_SHOT,
} from "@/data/site";
import { isLocale } from "@/lib/i18n";
import Explorer from "./Explorer";
import Flow from "./Flow";
import { Reach, Rules, Stack, Why } from "./Visuals";
import { getUm } from "./um";
import "@/components/ui/KpiLedger.css";
import "@/components/sections/TideBand.css";
import "@/components/case-study/CaseStudy.css";
import "./um.css";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!SHOW_UNIMETRICS) notFound();
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "en";
  const t = getUm(locale);
  const url = locale === "ar" ? "/ar/work/unimetrics" : "/work/unimetrics";
  const languages = {
    en: "/work/unimetrics",
    ar: "/ar/work/unimetrics",
    "x-default": "/work/unimetrics",
  };
  return {
    title: t.meta,
    description: t.intro,
    alternates: { canonical: url, languages },
    openGraph: { type: "article", url, title: t.meta, description: t.intro },
  };
}

export default async function UniMetricsCaseStudy({ params }: Props) {
  const { lang } = await params;
  if (!SHOW_UNIMETRICS || !isLocale(lang)) notFound();
  const t = getUm(lang);

  return (
    <main id="main-content" data-page="case">
      <section className="case-hero tide" aria-labelledby="h-case">
        <TideCanvas />
        <div className="container">
          <BackToWork locale={lang}>
            <Icon name="arrowLeft" className="size-4 rtl:rotate-180" />
            {t.back}
          </BackToWork>
          <div className="case-hero-grid">
            <div className="case-hero-copy">
              <p className="lbl">{t.role}</p>
              <h1 className="cs-title" id="h-case">
                UniMetrics
              </h1>
              <p className="prov">
                <span className="status">
                  <span className="dot" aria-hidden="true"></span>
                  <span className="st st-live">{t.status}</span>
                </span>
              </p>
              <p className="cs-intro">{t.intro}</p>
            </div>
            <div className="case-hero-wall">
              <WorkKpis>
                {t.metrics.map(([value, label]) => (
                  <div key={label} className="kpi">
                    <dt>{label}</dt>
                    <dd>
                      <CountUp value={parseInt(value, 10)} />
                      {value.endsWith("+") ? <em>+</em> : null}
                    </dd>
                  </div>
                ))}
              </WorkKpis>
              <p className="lbl note">{t.note}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="case-sec um-sec um-shot">
        <div className="container">
          <div className="um-shots">
            <Screenshot
              src={UNIMETRICS_LOGIN_SHOT}
              host={UNIMETRICS_HOST}
              note={t.access}
              alt={t.loginAlt}
            />
            <Screenshot
              src={UNIMETRICS_SHOT}
              host={UNIMETRICS_HOST}
              note={t.access}
              alt={t.shotAlt}
            />
          </div>
          <p className="lbl note">{t.shotCaption}</p>
        </div>
      </section>

      {[
        { n: "01", block: t.problem, look: "why" },
        { n: "02", block: t.uses, look: "reach", panel: true },
        { n: "03", block: t.flow, ordered: true },
        { n: "04", explorer: true, panel: true },
        { n: "05", block: t.rules, look: "rules" },
        { n: "06", block: t.build, look: "stack", panel: true },
      ].map(({ n, block, ordered, explorer, panel, look }) => {
        return (
          <section key={n} className={panel ? "case-sec um-sec sec-panel" : "case-sec um-sec"}>
            <div className="container">
              {explorer ? (
                <>
                  <SectionHeader
                    number={n}
                    title={lang === "ar" ? "مستكشف الصلاحيات" : "Endpoint explorer"}
                    lead={
                      lang === "ar"
                        ? "اختر دورًا ومسارًا لترى من يُسمح له."
                        : "Pick a role and a route to see who gets through."
                    }
                  />
                  <Explorer lang={lang === "ar" ? "ar" : "en"} />
                </>
              ) : block && look === "reach" ? (
                <Reach
                  items={block.items}
                  head={<SectionHeader number={n} title={block.title} lead={block.lead} />}
                  hint={
                    lang === "ar"
                      ? "مرّر للتنقل بين الأدوار، أو اضغط على أحدها."
                      : "Scroll to move through the roles, or pick one."
                  }
                />
              ) : block ? (
                <>
                  <SectionHeader number={n} title={block.title} lead={block.lead} />
                  {ordered ? (
                    <Flow items={block.items} />
                  ) : (
                    (() => {
                      const View = { why: Why, rules: Rules, stack: Stack }[look as "why"];
                      return <View items={block.items} />;
                    })()
                  )}
                </>
              ) : null}
            </div>
          </section>
        );
      })}
    </main>
  );
}
