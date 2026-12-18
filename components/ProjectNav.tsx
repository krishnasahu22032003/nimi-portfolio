"use client";
/* components/ProjectNav.tsx   (or src/components/ProjectNav.tsx)
 *
 * End-of-project navigation (same idea as the bottom arrows on patrick.work/nba-2k55):
 *   ←  on the LEFT   · hover → "Back to Overview"  → goes to the project carousel (/projects)
 *   →  on the RIGHT  · hover → "Next project"      → goes to the next project in the CURATED order
 *                                                     (data/projectOrder.ts), NOT the carousel order
 *
 * · black arrows, drawn as SVG (crisp at any size), the arrow nudges a few px in its direction on hover
 * · the label fades in beside the arrow on hover AND on keyboard focus
 * · touch screens have no hover → the labels are always visible there
 * · the left edge lines up with the project's photo (--video-left), the right edge mirrors it
 * · the current project is read from the URL, so it works for every project without any extra data
 *
 * Rendered once, at the very end of components/ProjectDetail.tsx.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Familjen_Grotesk } from "next/font/google";
import { PROJECT_ORDER } from "../data/projectOrder";

const grotesk = Familjen_Grotesk({ subsets: ["latin"], weight: ["500"], display: "swap" });

/* ------------------------------ TUNING ------------------------------ */
const OVERVIEW_HREF = "/projects"; // the project carousel
const LABEL_BACK = "Back to Overview";
const LABEL_NEXT = "Next project";
const ARROW_W = 56; // px — arrow length (40px on phones, see CSS)
const ARROW_H = 24; // px
const ARROW_STROKE = 1.5;

/* next slug in the curated order. An unknown slug (not in the list) → starts the sequence;
   after the last project → back to the first. */
function nextSlug(current: string): string {
  const i = PROJECT_ORDER.indexOf(current);
  return PROJECT_ORDER[(i + 1) % PROJECT_ORDER.length];
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  /* a long thin line with an open head; the left arrow is the right arrow mirrored */
  return (
    <svg
      className="pn-arrow"
      viewBox={`0 0 ${ARROW_W} ${ARROW_H}`}
      width={ARROW_W}
      height={ARROW_H}
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={dir === "left" ? { transform: "scaleX(-1)" } : undefined}
    >
      <line x1="1" y1={ARROW_H / 2} x2={ARROW_W - 1} y2={ARROW_H / 2} stroke="currentColor" strokeWidth={ARROW_STROKE} strokeLinecap="round" />
      <polyline
        points={`${ARROW_W - 12},${ARROW_H / 2 - 10} ${ARROW_W - 1},${ARROW_H / 2} ${ARROW_W - 12},${ARROW_H / 2 + 10}`}
        stroke="currentColor"
        strokeWidth={ARROW_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ProjectNav() {
  const pathname = usePathname() ?? "";
  const current = pathname.split("/").filter(Boolean).pop() ?? "";
  const next = nextSlug(current);

  return (
    <nav className={`pn ${grotesk.className}`} aria-label="Project navigation">
      <Link href={OVERVIEW_HREF} className="pn-link pn-back" aria-label="Back to overview">
        <span className="pn-arrow-wrap">
          <Arrow dir="left" />
        </span>
        <span className="pn-label">{LABEL_BACK}</span>
      </Link>

      <Link href={`/projects/${next}`} className="pn-link pn-next" aria-label="Next project">
        <span className="pn-label">{LABEL_NEXT}</span>
        <span className="pn-arrow-wrap">
          <Arrow dir="right" />
        </span>
      </Link>

      <style>{CSS}</style>
    </nav>
  );
}

const CSS = `
.pn {
  box-sizing: border-box; width: 100%;
  display: flex; align-items: center; justify-content: space-between;
  height: clamp(220px, 40svh, 400px);
  padding: 0 var(--video-left, 16px);         /* same left edge as the project photo */
  background: #fff; color: #000;
}

.pn-link {
  display: inline-flex; align-items: center; gap: 20px;
  padding: 20px 0; color: #000; text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
.pn-link:focus { outline: none; }
.pn-link:focus-visible { outline: 2px solid #000; outline-offset: 6px; }

.pn-arrow-wrap { display: block; line-height: 0; }
.pn-arrow { display: block; transition: transform .5s cubic-bezier(.22, 1, .36, 1); }
/* the left arrow is mirrored with an inline scaleX(-1), so its nudge is wrapped: move the wrapper instead */
.pn-arrow-wrap { transition: transform .5s cubic-bezier(.22, 1, .36, 1); }

.pn-label {
  font-size: 12px; line-height: 18px; font-weight: 500;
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

@media (max-width: 820px) {
  .pn { padding: 0 16px; height: 200px; }
  .pn-link { gap: 12px; }
  .pn-arrow { width: 40px; height: auto; }
}

@media (prefers-reduced-motion: reduce) {
  .pn-arrow-wrap, .pn-label { transition: none !important; }
}
`;