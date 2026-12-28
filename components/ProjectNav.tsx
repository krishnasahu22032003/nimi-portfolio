"use client";
/* components/ProjectNav.tsx
 *
 * End-of-project arrows, shown ON the last page of every project (no extra page below the last video):
 *   ←  LEFT   · "Back to Overview" → /projects
 *   →  RIGHT  · "Next project"     → next project in the CURATED order (data/projectOrder.ts)
 *
 * · Fixed to the bottom of the screen and drawn into <body> (so .pd-root's container-type can't trap position:fixed).
 * · Takes up NO space in the page, so every project ends exactly at its last video.
 * · Fades in when the visitor reaches the end of the project.
 * · Arrow = ArrowIcon (same size + thickness as About / Contact). Label size and gap are derived from the arrow height.
 * · Touch screens have no hover → the labels are always visible there.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Familjen_Grotesk } from "next/font/google";
import { PROJECT_ORDER } from "../data/projectOrder";
import ArrowIcon, { ARROW_H } from "./ArrowIcon";

const grotesk = Familjen_Grotesk({ subsets: ["latin"], weight: ["500"], display: "swap" });

/* ------------------------------ TUNING ------------------------------ */
const OVERVIEW_HREF = "/projects"; // the project carousel
const LABEL_BACK = "Back to Overview";
const LABEL_NEXT = "Next project";

const LABEL_SIZE = Math.round(ARROW_H * 0.4); // 16px when the arrow is 40px tall
const LABEL_GAP = Math.round(ARROW_H * 0.5); //  20px
const SIDE = 8.56; //   vw — same left edge as the project photo (VIDEO_LEFT in ProjectDetail); right edge mirrors it
const BOTTOM = "clamp(24px, 6svh, 64px)"; // distance of the arrows from the bottom of the screen
const END_TOLERANCE = 48; // px from the bottom of the page that counts as "at the end"

/* next slug in the curated order. An unknown slug starts the sequence; after the last project → the first. */
function nextSlug(current: string): string {
  const i = PROJECT_ORDER.indexOf(current);
  return PROJECT_ORDER[(i + 1) % PROJECT_ORDER.length];
}

export default function ProjectNav() {
  const pathname = usePathname() ?? "";
  const current = pathname.split("/").filter(Boolean).pop() ?? "";
  const next = nextSlug(current);

  const [mounted, setMounted] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => setMounted(true), []);

  /* show the arrows once the visitor has reached the end of the project (the last video page) */
  useEffect(() => {
    const check = () => {
      const doc = document.documentElement;
      setAtEnd(window.scrollY + window.innerHeight >= doc.scrollHeight - END_TOLERANCE);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    const ro = new ResizeObserver(check); // the page grows while sections / videos load
    ro.observe(document.body);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      ro.disconnect();
    };
  }, [pathname]);

  if (!mounted) return null;

  return createPortal(
    <nav className={`pn ${grotesk.className}${atEnd ? " is-on" : ""}`} aria-label="Project navigation">
      <Link href={OVERVIEW_HREF} className="pn-link pn-back" aria-label="Back to overview" tabIndex={atEnd ? 0 : -1}>
        <span className="pn-arrow-wrap">
          <ArrowIcon dir="left" />
        </span>
        <span className="pn-label">{LABEL_BACK}</span>
      </Link>

      <Link href={`/projects/${next}`} className="pn-link pn-next" aria-label="Next project" tabIndex={atEnd ? 0 : -1}>
        <span className="pn-label">{LABEL_NEXT}</span>
        <span className="pn-arrow-wrap">
          <ArrowIcon dir="right" />
        </span>
      </Link>

      <style>{CSS}</style>
    </nav>,
    document.body
  );
}

const CSS = `
.pn {
  position: fixed; left: 0; right: 0; bottom: ${BOTTOM}; z-index: 60;
  box-sizing: border-box;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 ${SIDE}vw;
  color: #000;
  pointer-events: none;                 /* only the two links catch clicks, the video stays usable */
  opacity: 0; visibility: hidden;
  transition: opacity .5s ease, visibility 0s linear .5s;
}
.pn.is-on { opacity: 1; visibility: visible; transition: opacity .5s ease, visibility 0s; }

.pn-link {
  pointer-events: auto;
  display: inline-flex; align-items: center; gap: ${LABEL_GAP}px;
  padding: 12px 0; color: #000; text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
.pn-link:focus { outline: none; }
.pn-link:focus-visible { outline: 2px solid #000; outline-offset: 6px; }

.pn-arrow-wrap { display: block; line-height: 0; transition: transform .5s cubic-bezier(.22, 1, .36, 1); }

/* label size follows the arrow height */
.pn-label {
  font-size: ${LABEL_SIZE}px; line-height: 1.2; font-weight: 500;
  letter-spacing: .02em; text-transform: uppercase; white-space: nowrap;
  opacity: 0;
  transition: opacity .35s ease, transform .5s cubic-bezier(.22, 1, .36, 1);
}
.pn-back .pn-label { transform: translateX(-8px); }
.pn-next .pn-label { transform: translateX(8px); }

/* HOVER / KEYBOARD FOCUS: label appears, arrow nudges in its direction */
.pn-link:hover .pn-label,
.pn-link:focus-visible .pn-label { opacity: 1; transform: none; }
.pn-back:hover .pn-arrow-wrap,
.pn-back:focus-visible .pn-arrow-wrap { transform: translateX(-6px); }
.pn-next:hover .pn-arrow-wrap,
.pn-next:focus-visible .pn-arrow-wrap { transform: translateX(6px); }

/* touch screens can't hover → always show the labels */
@media (hover: none) {
  .pn-label { opacity: 1; transform: none; }
}

/* phones: compact bar with smaller arrows, kept off the video */
@media (max-width: 820px) {
  .pn {
    bottom: 0; z-index: 10000;
    padding: 8px 24px calc(8px + env(safe-area-inset-bottom));
    background: #fff; border-top: 1px solid #eee;
  }
  .pn-link { gap: 8px; min-height: 44px; padding: 0; }
  .pn-arrow-wrap svg { display: block; width: 24px; height: auto; }
  .pn-label { font-size: 11px; letter-spacing: .04em; opacity: 1; transform: none; }

  /* room at the end of the page, so the bar never covers the last video */
  .pd-root { padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
}

@media (prefers-reduced-motion: reduce) {
  .pn, .pn-arrow-wrap, .pn-label { transition: none !important; }
}
`;