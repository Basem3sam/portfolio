import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TideCanvas from "@/components/sections/TideCanvas";
import Work from "@/components/sections/Work";
import { getDictionary, isLocale } from "@/lib/i18n";
import "@/components/sections/TideBand.css";
import "@/components/case-study/CaseStudy.css";

type Props = { params: Promise<{ lang: string }> };

const COPY = {
  en: {
    title: "Work",
    lead: "Backend systems I have built or led, from production platforms to course projects.",
  },
  ar: {
    title: "الأعمال",
    lead: "أنظمة باك إند بنيتها أو قدتها، من منصات قيد التشغيل إلى مشاريع دراسية.",
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = COPY[lang === "ar" ? "ar" : "en"];
  const url = lang === "ar" ? "/ar/work" : "/work";
  return {
    title: `${t.title} | Basem Esam`,
    description: t.lead,
    alternates: {
      canonical: url,
      languages: { en: "/work", ar: "/ar/work", "x-default": "/work" },
    },
    openGraph: { url, title: t.title, description: t.lead },
  };
}

export default async function WorkPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = COPY[lang];
  const all = dict.work.projects;
  return (
    <main id="main-content">
      {/* The same opening frame as the case studies. */}
      <div data-page="case">
        <section className="case-hero tide wk-hero" aria-labelledby="h-work">
          <TideCanvas />
          <div className="container">
            <div className="case-hero-grid">
              <div className="case-hero-copy">
                <h1 className="cs-title" id="h-work">
                  {t.title}
                </h1>
                <p className="cs-intro">{t.lead}</p>
              </div>
              <nav className="wk-index" aria-label={t.title}>
                {all.map((p) => (
                  <a key={p.id} href={`#p-${p.id}`}>
                    <strong>{p.name}</strong>
                    <span data-s={p.status}>
                      {dict.work.status[p.status as keyof typeof dict.work.status]}
                    </span>
                  </a>
                ))}
              </nav>
            </div>
          </div>
        </section>
      </div>
      <Work dict={dict.work} github={dict.github} locale={lang} bare />
    </main>
  );
}
