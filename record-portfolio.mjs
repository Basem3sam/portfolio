// record-portfolio.mjs  (v4)
// Records a captioned demo video of the whole portfolio, with smooth scrolling.
//
// Run from the portfolio project folder (where @playwright/test is installed):
//   npx playwright install chromium        (first time only)
//   CHANNEL=chrome node record-portfolio.mjs
//
// Options (environment variables):
//   CHANNEL=chrome                   use your installed Google Chrome (best: real GPU)
//   LENGTH=short|full                short (default) is about 75-90 seconds at SPEED=1.4;
//                                    full tours every section (about 3 minutes)
//   SPEED=1.4                        1 = normal pace. 1.4 = brisker (recommended)
//   THEME=dark                       dark (default) or light
//   FRESH=1                          throw away the saved browser profile and warm up again
//   SCREEN=1                         do NOT record with Playwright; you record the window with
//                                    Win+Alt+R or OBS while the script drives the browser
//                                    (smoothest result: the recorder is hardware-accelerated)
//   BASE_URL=http://localhost:3000   record your local copy instead of the live site
//   HEADLESS=1                       no visible window (NOT recommended: CPU graphics
//                                    switches the nebula and other effects off)
//   OUT=portfolio-demo               output file name, without extension
//
// Output: <OUT>.webm, plus <OUT>.mp4 (blank start trimmed) if ffmpeg is installed.
// Keep the browser window visible and don't touch the mouse while it records.

import { chromium } from "@playwright/test";
import { mkdir, rm, copyFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const BASE_URL = (process.env.BASE_URL || "https://basemesam.me").replace(/\/$/, "");
const OUT = process.env.OUT || "portfolio-demo";
const HEADLESS = process.env.HEADLESS === "1";
const CHANNEL = process.env.CHANNEL || undefined;
const SPEED = Math.max(0.5, Number(process.env.SPEED) || 1);
const THEME = process.env.THEME === "light" ? "light" : "dark";
const SCREEN = process.env.SCREEN === "1";
const SHORT = process.env.LENGTH !== "full";
// 16:9, exported as 1920x1080. The hero is capped at 880px tall (Hero.css), so the
// height must stay under that or the marquee below it peeks into the first screen.
const SIZE = { width: 1536, height: 864 };
const TMP_DIR = ".recording-tmp";
const PROFILE_DIR = ".recording-profile";

const D = (ms) => ms / SPEED; // every duration goes through here
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* Runs before every page load: a visible cursor and a caption bar.
   (Videos do not capture the real mouse pointer, so we draw one.) */
const OVERLAY_INIT = () => {
  const start = () => {
    if (document.getElementById("__rec_cursor")) return;

    const cursor = document.createElement("div");
    cursor.id = "__rec_cursor";
    cursor.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      "width:22px",
      "height:22px",
      "margin:-11px 0 0 -11px",
      "border-radius:50%",
      "background:rgba(194,65,12,.35)",
      "border:2px solid #c2410c",
      "box-shadow:0 0 0 4px rgba(194,65,12,.12)",
      "pointer-events:none",
      "z-index:2147483647",
      "transition:transform .12s ease, background .12s ease",
    ].join(";");
    document.documentElement.appendChild(cursor);

    document.addEventListener(
      "mousemove",
      (e) => {
        cursor.style.left = e.clientX + "px";
        cursor.style.top = e.clientY + "px";
      },
      true,
    );
    document.addEventListener(
      "mousedown",
      () => {
        cursor.style.transform = "scale(.7)";
        cursor.style.background = "rgba(194,65,12,.7)";
      },
      true,
    );
    document.addEventListener(
      "mouseup",
      () => {
        cursor.style.transform = "scale(1)";
        cursor.style.background = "rgba(194,65,12,.35)";
      },
      true,
    );

    const bar = document.createElement("div");
    bar.id = "__rec_caption";
    bar.style.cssText = [
      "position:fixed",
      "left:50%",
      "bottom:44px",
      "transform:translate(-50%,12px)",
      "max-width:80vw",
      "padding:16px 30px",
      "border-radius:14px",
      "background:rgba(20,16,12,.88)",
      "color:#fff",
      "font:600 32px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif",
      "letter-spacing:.2px",
      "text-align:center",
      "opacity:0",
      "transition:opacity .35s ease, transform .35s ease",
      "pointer-events:none",
      "z-index:2147483646",
    ].join(";");
    document.documentElement.appendChild(bar);

    window.__caption = (text) => {
      if (!text) {
        bar.style.opacity = "0";
        bar.style.transform = "translate(-50%,12px)";
        return;
      }
      bar.textContent = text;
      bar.style.opacity = "1";
      bar.style.transform = "translate(-50%,0)";
    };
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
};

async function main() {
  await rm(TMP_DIR, { recursive: true, force: true });
  await mkdir(TMP_DIR, { recursive: true });

  /* Force the site's "high" performance tier for the tab (PerfGovernor reads this),
     so a slow frame during recording never switches the effects off. */
  const FORCE_HIGH = () => {
    try {
      sessionStorage.setItem("perf-force", "high");
    } catch {}
  };
  // The site remembers its theme in localStorage; set it before every page load.
  const THEME_INIT = (theme) => {
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  };

  const launchOpts = (extra = {}) => {
    const opts = {
      headless: HEADLESS,
      channel: CHANNEL,
      args: [
        "--ignore-gpu-blocklist",
        "--enable-gpu-rasterization",
        "--enable-zero-copy",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
        "--window-size=1536,864",
      ],
      viewport: SIZE,
      deviceScaleFactor: 1,
      colorScheme: THEME,
      locale: "en-US",
      reducedMotion: "no-preference",
      ...extra,
    };
    if (SCREEN) {
      // True full screen for OBS: no tabs, no address bar, no taskbar, nothing cut off.
      opts.viewport = null;
      delete opts.deviceScaleFactor;
      opts.args = [...opts.args.filter((a) => !a.startsWith("--window-size")), "--kiosk"];
      opts.ignoreDefaultArgs = ["--enable-automation"];
    }
    return opts;
  };

  /* Phase 1 (not recorded): fill a saved browser profile. Visiting every page and
     scrolling through it once puts the scripts, images, fonts and compiled shaders
     in the browser's disk cache. The recorded run reuses that same profile, but loads
     every page FRESH, so its scroll animations still play for the first time. */
  if (process.env.FRESH === "1") await rm(PROFILE_DIR, { recursive: true, force: true });
  console.log(`Warming up the browser profile (not recorded) ...`);
  {
    const warm = await chromium.launchPersistentContext(PROFILE_DIR, launchOpts());
    await warm.addInitScript(FORCE_HIGH);
    await warm.addInitScript(THEME_INIT, THEME);
    const wp = warm.pages()[0] || (await warm.newPage());
    for (const path of ["/en", "/ar", "/links", "/work/trosc"]) {
      await wp.goto(`${BASE_URL}${path}`, { waitUntil: "load", timeout: 60000 }).catch(() => {});
      await wp.waitForLoadState("networkidle").catch(() => {});
      const h = await wp.evaluate(() => document.documentElement.scrollHeight).catch(() => 0);
      for (let y = 0; y < h; y += 450) {
        await wp.mouse.wheel(0, 450);
        await sleep(200);
      }
      await sleep(1200);
    }
    await warm.close();
  }

  /* Phase 2: the real run, on the warmed profile. */
  const context = await chromium.launchPersistentContext(
    PROFILE_DIR,
    launchOpts(SCREEN ? {} : { recordVideo: { dir: TMP_DIR, size: SIZE } }),
  );
  await context.addInitScript(FORCE_HIGH);
  await context.addInitScript(THEME_INIT, THEME);
  await context.addInitScript(OVERLAY_INIT);
  const page = context.pages()[0] || (await context.newPage());
  const recordStart = Date.now(); // the video clock starts here
  const video = page.video();
  if (SCREEN) {
    await sleep(800);
    Object.assign(SIZE, await page.evaluate(() => ({ width: innerWidth, height: innerHeight })));
    console.log(`  window: ${SIZE.width}x${SIZE.height} (best: 1536x864)`);
  }

  /* ---------------------------------------------------------- helpers */

  let mouse = { x: SIZE.width / 2, y: SIZE.height / 2 };

  const caption = async (text) => {
    await page.evaluate((t) => window.__caption && window.__caption(t), text).catch(() => {});
  };

  /* Move the pointer like a hand: a gentle curve (never a straight line), slow at the
     start and end, quicker in the middle, with a touch of tremor. */
  const glide = async (x, y) => {
    const from = { ...mouse };
    const dx = x - from.x;
    const dy = y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return;
    const n = clamp(Math.round(dist / 9), 16, 80);
    const dur = D(clamp(dist * 1.15, 380, 1500));
    // Bend the path sideways by a random amount, to either side.
    const bend = (0.05 + Math.random() * 0.14) * dist * (Math.random() < 0.5 ? -1 : 1);
    const cx = (from.x + x) / 2 + (-dy / dist) * bend;
    const cy = (from.y + y) / 2 + (dx / dist) * bend;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const px = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * cx + e * e * x;
      const py = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * cy + e * e * y;
      const jitter = i < n ? 0.5 : 0;
      await page.mouse.move(
        px + (Math.random() - 0.5) * jitter * 2,
        py + (Math.random() - 0.5) * jitter * 2,
      );
      await sleep(dur / n);
    }
    await page.mouse.move(x, y);
    mouse = { x, y };
  };

  /* A natural glance somewhere else on the page: a new random spot each time,
     never the same back-and-forth. Used in the pauses between scrolls. */
  const wander = async () => {
    let x;
    let y;
    do {
      x = SIZE.width * 0.26 + Math.random() * SIZE.width * 0.48;
      y = 280 + Math.random() * 400;
    } while (Math.hypot(x - mouse.x, y - mouse.y) < 220);
    await glide(x, y);
    await sleep(D(250 + Math.random() * 450));
  };

  const glideTo = async (locator, { dx = 0, dy = 0 } = {}) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error("element has no box");
    await glide(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy);
  };

  /* ---- Scrolling -------------------------------------------------------
     The site smooths the mouse wheel with Lenis (lerp), which keeps gliding after
     the last wheel event. Positions worked out from wheel events were therefore
     always a little off, and every later correction looked like a hop backwards.
     So the page is scrolled directly instead: an ease-in-out animation, run inside
     the page on every animation frame, that lands EXACTLY on an absolute position.
     Lenis follows native scrolling whenever it is idle, so the site's own scroll
     animations (reveals, depth, scroll story) still play as normal. */
  const NAV_H = 84; // the floating navbar covers about this much of the top
  // Gentler than the other pauses: SPEED only half-applies to scrolling, because a fast
  // scroll is what looks choppy in a 25 fps recording. About 850 px/s on average.
  const DS = (ms) => ms / (1 + (SPEED - 1) * 0.5);
  const travelMs = (dist) => clamp(Math.abs(dist) / 0.85, 1000, 4600);

  const waitScrollIdle = async (quiet = 350, max = 7000) => {
    let last = -1;
    let since = Date.now();
    const begin = Date.now();
    while (Date.now() - begin < max) {
      const y = await page.evaluate(() => window.scrollY);
      if (Math.abs(y - last) < 1) {
        if (Date.now() - since >= quiet) return;
      } else {
        last = y;
        since = Date.now();
      }
      await sleep(60);
    }
  };

  const pageScrollTo = async (y, ms, linear = false) => {
    await waitScrollIdle(200, 3000); // never fight a glide the site is still doing
    const info = await page.evaluate(() => ({
      y: window.scrollY,
      max: document.documentElement.scrollHeight - window.innerHeight,
    }));
    const target = clamp(y, 0, Math.max(0, info.max));
    if (Math.abs(target - info.y) < 2) return;
    await page.evaluate(
      ([from, to, dur, linear]) =>
        new Promise((resolve) => {
          const t0 = performance.now();
          // linear: short ramps at both ends, constant speed between. Otherwise a sine curve.
          const r = 0.08;
          const e = linear
            ? (t) =>
                t < r
                  ? (t * t) / (2 * r * (1 - r))
                  : t > 1 - r
                    ? 1 - ((1 - t) * (1 - t)) / (2 * r * (1 - r))
                    : (t - r / 2) / (1 - r)
            : (t) => -(Math.cos(Math.PI * t) - 1) / 2;
          const tick = (now) => {
            const t = Math.min(1, (now - t0) / dur);
            window.scrollTo({ top: from + (to - from) * e(t), left: 0, behavior: "instant" });
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        }),
      [info.y, target, DS(ms), linear],
    );
    await sleep(D(350));
  };

  /* Scroll by a distance (relative), landing on an exact position. */
  const wheelScroll = async (distance, ms) => {
    const y = await page.evaluate(() => window.scrollY);
    await pageScrollTo(y + distance, ms);
  };

  const rectOf = (loc) =>
    loc.first().evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, height: b.height };
    });

  /* Put an element's top just under the navbar. */
  const scrollTo = async (loc, offset = NAV_H + 12) => {
    const { top } = await rectOf(loc);
    const d = top - offset;
    if (Math.abs(d) < 24) return;
    await wheelScroll(d, travelMs(d));
  };

  /* Bring an element fully on screen in the space under the navbar: centred if it
     fits, otherwise its top lined up under the navbar. Measures again afterwards
     and nudges once if the layout moved while scrolling (images, fonts loading). */
  const frame = async (loc, { gap = 20 } = {}) => {
    for (let i = 0; i < 2; i++) {
      const { top, height } = await rectOf(loc);
      const free = SIZE.height - NAV_H;
      const target = height <= free - gap * 2 ? NAV_H + (free - height) / 2 : NAV_H + gap;
      const d = top - target;
      if (Math.abs(d) < 14) return;
      await wheelScroll(d, i === 0 ? travelMs(d) : 500);
    }
  };
  const centerOnScreen = (loc) => frame(loc);
  const ensureVisible = (loc) => frame(loc);

  /* Click with the real mouse at the element's centre. Unlike locator.click(),
     this never scrolls anything (page or inner list) behind the viewer's back. */
  const humanClick = async (loc) => {
    const box = await loc.first().boundingBox();
    if (!box) throw new Error("element has no box");
    await glide(box.x + box.width / 2, box.y + box.height / 2, 36);
    await sleep(D(350));
    await page.mouse.down();
    await sleep(70);
    await page.mouse.up();
  };

  /* Scroll an inner scrollable element (like the explorer's list) smoothly,
     by script. No wheel events are sent, so the page itself can never move. */
  const smoothScrollElement = (loc, to, ms) =>
    loc.first().evaluate(
      (el, [target, dur]) =>
        new Promise((resolve) => {
          el.style.scrollBehavior = "auto";
          const from = el.scrollTop;
          const t0 = performance.now();
          const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
          const tick = (now) => {
            const t = Math.min(1, (now - t0) / dur);
            el.scrollTop = from + (target - from) * ease(t);
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        }),
      [to, D(ms)],
    );

  /* Fade the caption out before a page change, so it never gets cut off. */
  const fadeCaption = async () => {
    await caption("");
    await sleep(500);
  };

  /* Read a whole section. Arrives at its top, pauses, then glides down in even steps
     chosen so the LAST step ends exactly with the section's bottom edge in view (never
     into the next section), pausing after each step so the animations can be seen. */
  const tour = async (
    sec,
    text,
    { speed = 340, maxStops = 14, align = true, hold = 1500 } = {},
  ) => {
    if (text) await caption(text);
    const measure = () =>
      sec.first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          bottom: r.bottom + window.scrollY,
          top: r.top + window.scrollY,
          y: window.scrollY,
          max: document.documentElement.scrollHeight - window.innerHeight,
        };
      });

    if (align) {
      const m0 = await measure();
      const startY = m0.top - (NAV_H + 12);
      if (Math.abs(m0.y - startY) > 40) await pageScrollTo(startY, travelMs(startY - m0.y));
    }
    await sleep(D(hold));

    const natural = (r) => Math.ceil(r / (0.8 * (SIZE.height - NAV_H)));
    for (let k = 0; k < maxStops; k++) {
      const m = await measure();
      const end = Math.min(m.max, m.bottom - SIZE.height + 24);
      const remain = end - m.y;
      if (remain < 40) break;
      const left = Math.max(1, Math.min(maxStops - k, natural(remain)));
      const step = remain / left;
      await pageScrollTo(m.y + step, clamp((step / speed) * 1000, 1000, 4800));
      await sleep(D(450));
      await wander();
    }
  };

  /* Layout position of one or more elements, ignoring CSS transforms (reveal
     slide-ins and card scaling would otherwise throw the measurement off). */
  const layoutBox = (selector) =>
    page.evaluate((sel) => {
      const boxes = [...document.querySelectorAll(sel)].map((el) => {
        let top = 0;
        for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
        return { top, bottom: top + el.offsetHeight };
      });
      return boxes.sort((a, b) => a.top - b.top);
    }, selector);

  // Extra pixels if you want every component higher (positive) or lower (negative).
  const NUDGE = Number(process.env.NUDGE) || 0;

  /* Centre one component (or one row of cards) in the space under the navbar.
     If it is too tall, show its top, then its bottom. */
  const showBlock = async ({ top, bottom }) => {
    const free = SIZE.height - NAV_H;
    const h = bottom - top;
    const stops =
      h <= free - 16
        ? [top - NAV_H - (free - h) / 2]
        : [top - NAV_H - 8, bottom - SIZE.height + 16];
    for (const stop of stops) {
      const y = await page.evaluate(() => window.scrollY);
      await pageScrollTo(stop + NUDGE, travelMs(stop - y));
      await sleep(D(1100));
      await wander();
    }
  };

  const showWork = async () => {
    const [featured] = await layoutBox("#work .feat-wrap");
    if (featured) await showBlock(featured);
    // Cards that share a row are one block.
    const rows = [];
    for (const c of await layoutBox("#work .card-wrap")) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row.top - c.top) < 40) row.bottom = Math.max(row.bottom, c.bottom);
      else rows.push({ ...c });
    }
    for (const row of rows) await showBlock(row);
    if (!SHORT) {
      const [live] = await layoutBox("#work .live-block");
      if (live) await showBlock(live);
    }
  };

  /* Scroll into the Stack by hand and let the request travel all five layers.
     The start and end points use the same formula as the site's lib/story.ts. */
  const showStack = async () => {
    const [flow] = await layoutBox("#stack .sflow");
    if (!flow) throw new Error("no .sflow");
    const vh = SIZE.height;
    const h = flow.bottom - flow.top;
    const start = flow.top - vh * 0.9; // packet at the Edge
    const end = start + vh * 0.44 + Math.max(0, h - vh * 0.6); // packet at Ship

    await caption("The stack, as a flow");
    // Park the pointer at the edge: hovering a column or plate lights a second plate.
    await glide(6, vh / 2);
    const y = await page.evaluate(() => window.scrollY);
    await pageScrollTo(start, travelMs(start - y));
    await pageScrollTo(end, SHORT ? 7000 : 9500, true);
    await sleep(D(1500));
    // Settle on the finished diagram, but never scroll up (that rewinds the animation).
    const centred = flow.top - NAV_H - Math.max(8, (vh - NAV_H - h) / 2);
    if (centred > end + 20) await pageScrollTo(centred, travelMs(centred - end));
    await sleep(D(2000));
  };

  const scrollToBottom = async (hold = 3200) => {
    // Recording only: make the footer a full screen tall, with its content centred.
    await page.addStyleTag({
      content: ".foot{min-height:100vh;display:flex;flex-direction:column;justify-content:center}",
    });
    await sleep(200);
    const info = await page.evaluate(() => ({
      y: window.scrollY,
      max: document.documentElement.scrollHeight - window.innerHeight,
    }));
    await pageScrollTo(info.max, clamp((info.max - info.y) * 0.9, 1200, 4200));
    await sleep(D(hold));
  };

  /* Go back up the way a visitor would: press the floating "back to top" button. */
  const goTop = async () => {
    const btn = page.locator('a.fixed[href="#"]:visible').first();
    try {
      await btn.waitFor({ state: "visible", timeout: 4000 });
      await caption("");
      await humanClick(btn);
      await waitScrollIdle(600, 9000);
      await sleep(D(700));
    } catch {
      await scrollToTopSmooth(); // the button was not there: fall back to a smooth scroll
    }
  };

  const scrollToTopSmooth = async () => {
    const y = await page.evaluate(() => window.scrollY);
    await pageScrollTo(0, clamp(y * 0.45, 1400, 3800));
  };

  /* Click a real navbar anchor, so the site's own anchor animation plays. */
  const navClick = async (id) => {
    const link = page.locator(`nav a[href="#${id}"]:visible`).first();
    await link.waitFor({ state: "visible", timeout: 5000 });
    await glideTo(link);
    await sleep(D(350));
    await humanClick(link);
    await waitScrollIdle();
    await sleep(D(700));
  };

  /* A step that must never break the whole recording. */
  const safe = async (name, fn) => {
    try {
      await fn();
    } catch (err) {
      console.warn(`  ! skipped "${name}": ${err.message.split("\n")[0]}`);
    }
  };

  const settle = async () => {
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
    // Any input wakes the deferred scroll/story engine early.
    await page.mouse.move(mouse.x + 3, mouse.y + 3);
    await page
      .waitForFunction(() => document.documentElement.hasAttribute("data-story-on"), null, {
        timeout: 6000,
      })
      .catch(() => {});
    await sleep(1200);
  };

  /* ----------------------------------------------------------- script */

  console.log(`Recording ${BASE_URL} ...`);

  /* 1. Hero: a FRESH load, so the entrance animations play for the viewer */
  if (SCREEN) {
    // A quiet, theme-coloured blank page while you start your screen recorder.
    await page.setContent(
      `<body style="margin:0;background:${THEME === "dark" ? "#0e1522" : "#fbfbfd"}"></body>`,
    );
    console.log(
      "\n  >>> START YOUR SCREEN RECORDER NOW (Win+Alt+R, with this browser window focused).",
    );
    for (let i = 10; i > 0; i--) {
      process.stdout.write(`      the page loads in ${i} ...  \r`);
      await sleep(1000);
    }
    console.log("      recording ...                ");
  }

  await page.goto(`${BASE_URL}/en`, { waitUntil: "load", timeout: 60000 });
  await page
    .locator(".pf img")
    .first()
    .waitFor({ state: "visible", timeout: 15000 })
    .catch(() => {});
  // The video starts at the first paint of the hero (everything before is cut).
  const readyOffset = Math.max(0, (Date.now() - recordStart) / 1000 - 0.3);
  await caption("My new portfolio");
  await settle(); // wakes the smooth-scroll engine without scrolling anything

  const gpu = await page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return "no WebGL2";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  const perf = await page.evaluate(() => document.documentElement.dataset.perf);
  console.log(`  graphics: ${gpu} | perf tier: ${perf}`);
  if (
    /swiftshader|llvmpipe|softpipe|software|microsoft basic render|no WebGL2/i.test(String(gpu))
  ) {
    console.warn(
      "  ! The browser is using CPU graphics, so the nebula will be OFF.\n" +
        "    Run again with:  CHANNEL=chrome node record-portfolio.mjs   (needs Google Chrome)",
    );
  }

  await safe("hero", async () => {
    await glide(500, 560, 30);
    await caption("My new portfolio");
    await sleep(D(2200));
    // Sweep the pointer across the hero so the nebula follows it.
    await glide(980, 330);
    await sleep(D(500));
    await glide(640, 560);
    await caption("Backend engineer. 100+ endpoints in production.");
    await sleep(D(2400));
  });

  /* 2. Whole home page, section by section, through the real nav links */
  await safe("work", async () => {
    // First visit: no navbar click. Scroll down from the hero the way a visitor reads
    // (the navbar's Work link is used later, on the way to the case study).
    await caption("Real projects, real numbers");
    await showWork();
  });

  await safe("experience", async () => {
    await navClick("experience");
    await tour(page.locator("#experience"), "Experience and impact", {
      speed: SHORT ? 440 : 340,
      maxStops: SHORT ? 1 : 14,
      align: false,
    });
  });

  await safe("stack", showStack);

  await safe("about", async () => {
    await navClick("about");
    if (SHORT) {
      await caption("About me");
      await sleep(D(2400));
    } else {
      await tour(page.locator("#about"), "About me", { align: false });
    }
  });

  await safe("contact and footer", async () => {
    await navClick("contact");
    await tour(page.locator("#contact"), "Let's talk", { maxStops: SHORT ? 1 : 14, align: false });
    await caption("");
    await scrollToBottom(SHORT ? 2000 : 3000);
  });

  /* 3. Light and dark: the palette flips to the other theme, then back */
  await safe("light and dark", async () => {
    const wantDark = THEME === "light"; // the theme we flip TO
    const isDark = () => page.evaluate(() => document.body.classList.contains("dark-mode"));

    await goTop();
    await caption("Press Ctrl + K to jump anywhere");
    await sleep(D(1500));
    await page.keyboard.press("Control+K");
    await page.locator('[role="dialog"]').waitFor({ timeout: 5000 });
    await sleep(D(1200));
    await page.keyboard.type("theme", { delay: 150 });
    await sleep(D(1000));
    await caption("Light and dark, both designed");
    await page.keyboard.press("Enter");
    await sleep(D(1800));

    // Fallback: if the palette did not flip the theme, use the navbar button.
    if ((await isDark()) !== wantDark) {
      await page.keyboard.press("Escape").catch(() => {});
      await humanClick(page.locator("#darkModeToggle"));
      await sleep(D(1800));
    }

    // Show the other theme: hero first, then a stretch of the page.
    await glide(950, 360, 80);
    await glide(420, 520, 80);
    await sleep(D(1500));
    if (SHORT) {
      await sleep(D(900));
    } else {
      await wheelScroll(1100, 4200);
      await sleep(D(900));
      await wheelScroll(-1100, 2600);
      await sleep(D(600));
    }

    // Back to the main theme with the real button.
    await humanClick(page.locator("#darkModeToggle"));
    await sleep(D(2400));
  });

  /* 4. Arabic, right to left */
  await safe("arabic", async () => {
    const ar = page.locator('a[hreflang="ar"]:visible').first();
    await glideTo(ar);
    await caption("Fully bilingual, with real right-to-left layout");
    await sleep(D(1900));
    await fadeCaption(); // fade out before the page changes
    await humanClick(ar);
    await page.waitForURL(/\/ar/, { timeout: 15000 });
    await settle();
    await caption("Fully bilingual, with real right-to-left layout");
    await sleep(D(2600));
    await wheelScroll(SHORT ? 700 : 1500, SHORT ? 2600 : 5200);
    await sleep(D(1200));
  });

  /* 5. Case study, through a real click so the page transition plays */
  await safe("open case study", async () => {
    await fadeCaption();
    await page.goto(`${BASE_URL}/en`, { waitUntil: "load", timeout: 60000 });
    await settle();
    await navClick("work");
    const link = page.locator('a[href$="/work/trosc"]:visible').first();
    // Frame the whole project card so the viewer sees what they are about to open.
    const card = link.locator(
      'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " feat-wrap ")][1]',
    );
    await frame((await card.count()) ? card : link);
    // If the card is taller than the window, make sure the link itself is comfortably in view.
    const lr = await rectOf(link);
    if (lr.bottom > SIZE.height - 90) await wheelScroll(lr.bottom - (SIZE.height - 130), 800);
    await glideTo(link);
    await caption("A full case study of my production API");
    await sleep(D(1900));
    await fadeCaption(); // fade out before the page changes
    await humanClick(link);
    await page.waitForURL(/work\/trosc/, { timeout: 20000 });
    await page.waitForLoadState("load").catch(() => {});
    await sleep(D(2200));
  });

  const captions = {
    "h-case": "A real system, documented end to end",
    "h-path": "Every request, step by step",
    "h-arch": "Architecture and security layers",
    "h-fe": "The live frontend it powers",
  };

  await safe("case study tour", async () => {
    const secs = page.locator("main > section");
    const n = await secs.count();
    for (let i = 0; i < n; i++) {
      const sec = secs.nth(i);
      const id = (await sec.getAttribute("aria-labelledby")) || "";
      if (SHORT && id === "h-case") continue; // the hero was just seen on arrival

      if (id === "h-ex") {
        await safe("endpoint explorer", async () => {
          const explorer = page.locator(".explorer").first();
          const list = page.locator(".explorer .ex-list").first();
          const buttons = page.locator(".explorer .ex-list button");
          const run = page.locator(".explorer .ex-bar button.btn-primary").first();

          // 1. Centre the whole explorer once. From here the page does not move.
          await caption("Try the API right in the page");
          await centerOnScreen(explorer);
          await sleep(D(1800));

          // Indexes of the endpoint buttons that are fully inside the list's window.
          const visible = () =>
            list.evaluate((ul) => {
              const box = ul.getBoundingClientRect();
              const out = [];
              ul.querySelectorAll("button").forEach((b, i) => {
                const r = b.getBoundingClientRect();
                // keep clear of the sticky group header (about 40px at the top)
                if (r.top >= box.top + 46 && r.bottom <= box.bottom - 6) out.push(i);
              });
              return out;
            });

          const tryEndpoint = async (idx) => {
            await centerOnScreen(explorer); // keeps the whole explorer in view (no-op if it already is)
            await humanClick(buttons.nth(idx));
            await sleep(D(900));
            await humanClick(run);
            await page
              .locator('.explorer .ex-stats[data-state="done"]')
              .waitFor({ timeout: 8000 })
              .catch(() => {});
            await centerOnScreen(explorer);
            await sleep(D(3200)); // time to read the status, time and response body
          };

          // 2. A public endpoint near the top of the list.
          let v = await visible();
          if (!v.length) throw new Error("no visible endpoints in the list");
          await tryEndpoint(v[0]);

          // 3. Another one from the middle of what is showing (full cut only).
          if (!SHORT) {
            v = await visible();
            await tryEndpoint(v[Math.floor(v.length / 2)]);
          }

          // 4. Scroll the list itself, smoothly, to reveal the protected and admin
          //    endpoints, then try one of those.
          const room = await list.evaluate((ul) => ul.scrollHeight - ul.clientHeight);
          if (room > 20) {
            const box = await list.boundingBox();
            await glide(box.x + box.width / 2, box.y + box.height / 2, 30);
            await smoothScrollElement(list, room, 2400);
            await sleep(D(700));
            v = await visible();
            await tryEndpoint(v[Math.max(0, v.length - 2)]);
          }
          await sleep(D(600));
        });
        continue;
      }

      await tour(
        sec,
        captions[id] || "",
        SHORT ? { speed: 460, maxStops: 1, hold: 900 } : { speed: 300 },
      );
    }
    await caption("");
    await scrollToBottom(SHORT ? 1500 : 2600);
  });

  /* 6. Link-in-bio page */
  await safe("links page", async () => {
    await fadeCaption();
    await page.goto(`${BASE_URL}/links`, { waitUntil: "load", timeout: 60000 });
    await settle();
    await caption("Plus a link-in-bio page");
    await sleep(D(1800));
    // Read the whole page, then come back up.
    await tour(page.locator(".links2"), null, {
      speed: SHORT ? 380 : 300,
      maxStops: SHORT ? 2 : 4,
      align: false,
      hold: 600,
    });
    await sleep(D(700));
    // Hover GitHub and TROSC while they are fully on screen.
    await safe("hover tiles", async () => {
      await centerOnScreen(page.locator(".lk-tiles").first());
      await sleep(D(700));
      const tiles = page.locator(".lk-tiles a:visible");
      for (let i = 0; i < (await tiles.count()); i++) {
        await glideTo(tiles.nth(i));
        await sleep(D(1300));
      }
    });
    await sleep(D(600));
  });

  /* 7. Easter egg teaser (does NOT reveal the solution) */
  await safe("easter egg teaser", async () => {
    await fadeCaption();
    await page.goto(`${BASE_URL}/en`, { waitUntil: "load", timeout: 60000 });
    await settle();
    await sleep(D(500));
    const photo = page.locator(".pf").first();
    await caption("There is a secret on this page...");
    await sleep(D(2200));
    await glideTo(photo, { dy: 10 });
    await sleep(D(700));
    await caption("Can you find it?");
    // Two clicks only: enough to see it react, nothing more.
    await page.mouse.down();
    await page.mouse.up();
    await sleep(D(1500));
    await page.mouse.down();
    await page.mouse.up();
    await sleep(D(2200));
  });

  /* 8. End card */
  await caption(`${BASE_URL.replace(/^https?:\/\//, "")}`);
  await sleep(D(3200));
  await caption("");
  await sleep(500);

  /* ----------------------------------------------------------- finish */

  if (SCREEN) {
    await context.close();
    console.log("\nDone. STOP YOUR SCREEN RECORDER NOW (Win+Alt+R again).");
    console.log("The video is saved by the recorder (Windows: Videos\\Captures).");
    await rm(TMP_DIR, { recursive: true, force: true }).catch(() => {});
    return;
  }

  const tmpPath = await video.path(); // where Playwright keeps the recording
  await context.close(); // flushes the video to disk and closes the browser

  const finalPath = `${OUT}.webm`;
  await rm(finalPath, { force: true }).catch(() => {});
  let savedPath = finalPath;

  let saved = false;
  // The browser is closed by context.close() above, so just copy the finished file.
  // 2nd try: plain copy, retrying a few times in case Windows is still releasing the file.
  for (let i = 0; i < 8 && !saved; i++) {
    try {
      await copyFile(tmpPath, finalPath);
      saved = true;
    } catch {
      await sleep(600);
    }
  }

  if (saved) {
    await rm(TMP_DIR, { recursive: true, force: true }).catch(() => {});
  } else {
    // Last resort: never lose the recording.
    savedPath = tmpPath;
    console.warn(`  ! Could not write ${finalPath}. Is an old copy open in a player?`);
    console.warn(`    Your recording is safe here: ${tmpPath}`);
  }

  console.log(`\nDone: ${savedPath}  (blank start: ${readyOffset.toFixed(1)}s)`);

  const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
  if (hasFfmpeg) {
    const mp4 = `${OUT}.mp4`;
    const r = spawnSync(
      "ffmpeg",
      [
        "-y",
        "-ss",
        readyOffset.toFixed(2),
        "-i",
        savedPath,
        "-vf",
        "scale=1920:1080:flags=lanczos",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-r",
        "30",
        "-movflags",
        "+faststart",
        mp4,
      ],
      { stdio: "ignore" },
    );
    console.log(r.status === 0 ? `MP4 ready (trimmed): ${mp4}` : "ffmpeg failed to convert.");
  } else {
    console.log(
      `ffmpeg not found. In CapCut/Clipchamp, cut the first ${readyOffset.toFixed(1)}s of ${savedPath}, then export MP4.\n` +
        `Or install ffmpeg and run:\n  ffmpeg -ss ${readyOffset.toFixed(2)} -i ${savedPath} -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -pix_fmt yuv420p -crf 18 -r 30 -movflags +faststart ${OUT}.mp4`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
