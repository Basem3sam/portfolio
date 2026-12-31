export const SITE_URL = "https://basemesam.me/";
/** The hero/link-stage portrait: a transparent cut-out (mockup `PHOTO`, 640×598). */
export const PROFILE_CUTOUT = "/assets/images/portrait-cutout.webp";
/** The same cut-out at three widths (the full file is 2508px square and decodes
    to ~25 MB). The browser picks the smallest that still covers the display
    size at its pixel ratio, so phones fetch ~40-75 KB instead of 150 KB. */
export const PROFILE_CUTOUT_SRCSET = [
  "/assets/images/portrait-cutout-900.webp 900w",
  "/assets/images/portrait-cutout-1300.webp 1300w",
  "/assets/images/portrait-cutout-1800.webp 1800w",
  "/assets/images/portrait-cutout.webp 2508w",
].join(", ");
/** Hero: the photo is drawn 125.6% of the portrait box wide, up to 1.19x that
    box on desktop (see Hero.css, --B): about 805px stacked (box up to 640px) and
    at most ~785px side by side (box up to ~525px). */
export const PROFILE_CUTOUT_SIZES_HERO = "(max-width: 991px) min(805px, 126vw), 790px";
/** Links card: the photo is ~1.28 x the stage height. */
export const PROFILE_CUTOUT_SIZES_LINKS = "420px";
export const CV_PATH = "/assets/documents/basem-esam-cv.pdf";
export const LINKEDIN_URL = "https://linkedin.com/in/BasemEsam";
export const GITHUB_URL = "https://github.com/basem3sam";
export const EMAIL = "basem.esam.omar@gmail.com";
export const MAILTO = `mailto:${EMAIL}`;
export const TROSC_URL = "https://trosc.vercel.app/";
export const PHONE_DISPLAY = "+20 112 350 5981";
export const PHONE_TEL = "tel:+201123505981";
export const TROSC_REPO_URL = "https://github.com/Basem3sam/trosc-backend";
export const TROSC_API_DOCS_URL = "https://github.com/Basem3sam/trosc-backend/blob/HEAD/API.md";
export const LARAVEL_REPO_URL = "https://github.com/Basem3sam/laravel-ecommerce-app";
/* Set to true, commit and push on announcement day. */
export const SHOW_UNIMETRICS: boolean = false;

export const isPublicProject = (id: string) => SHOW_UNIMETRICS || id !== "unimetrics";

/* UniMetrics is reachable by university accounts only, so the site shows a
   screenshot of it and never links to it. */
export const UNIMETRICS_HOST = "unimetrics.suez.edu.eg";
export const UNIMETRICS_SHOT = "/assets/images/projects/unimetrics-dashboard.webp";
export const UNIMETRICS_LOGIN_SHOT = "/assets/images/projects/unimetrics-login.webp";
export const SMARTSIM_REPO_URL = "https://github.com/Basem3sam/smartsim-home-automation";
export const NEUROSCAN_REPO_URL = "https://github.com/Basem3sam/neuroscan-ai";
export const ZABTHALAHAK_URL = "https://zabthalahak.vercel.app/";
export const ZABTHALAHAK_FRONTEND_REPO_URL = "https://github.com/Basem3sam/zabthalahak-frontend";
export const ZABTHALAHAK_BACKEND_REPO_URL = "https://github.com/Basem3sam/zabthalahak-backend";

/** The projects as the command palette lists them: a light copy of the
 *  dictionary's, so the palette does not ship every description. A test keeps
 *  the two in step. */
export const PROJECT_INDEX: { id: string; name: string; nameAr?: string; caseStudy?: boolean }[] = [
  ...(SHOW_UNIMETRICS ? [{ id: "unimetrics", name: "UniMetrics", caseStudy: true }] : []),
  { id: "trosc", name: "trosc-backend", caseStudy: true },
  { id: "store-advisor", name: "store-advisor" },
  { id: "zabthalahak", name: "zabthalahak", nameAr: "ظبطهالك" },
  { id: "smartsim", name: "SmartSim" },
  { id: "eshteghala", name: "Eshteghala" },
  { id: "laravel", name: "laravel-ecommerce-app" },
  { id: "neuroscan", name: "neuroscan-ai" },
];
