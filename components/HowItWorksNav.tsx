"use client";

/* components/HowItWorksNav.tsx
 *
 * BUILD · COMPOSE · INTERPRET · PERFORM — the timeline exactly as on her Canva pages 102 + 103.
 * A separate component (CSS prefix "hwn-"): the old HowItWorksTimeline is untouched.
 *
 *   · hand-drawn dots, about 20 px across: white ring = other steps · solid black = the CURRENT step
 *   · three short black dashes between the dots
 *   · Comico, uppercase names under the dots, as on Canva
 *   · click a dot or its name to go to that step · ← → move between steps · NO animation
 *
 * USE   <HowItWorksNav active="build" />                    Build, Compose, Environment, Characters  (artboard --cu / --ax / --y0)
 *       <HowItWorksNav active="interpret" stack="tablet" />  Interpret, Scene, Perform                 (artboard --u)
 *   stack="phone"  (default) → switches to the phone row at ≤ 820px
 *   stack="tablet"           → switches at < 1100px wide or < 640px tall (the same breakpoint as Interpret / Scene / Perform)
 *   show={false}             → keeps the row in place but invisible (used on the "For example" page of the scene)
 *
 * A dot jumps to the first element with data-hiw-step="<key>".
 * All numbers are artboard px on her 1440 × 900 page. Tune them here only.
 */
import { useRef } from "react";
import type { CSSProperties, KeyboardEvent } from "react";

/* ------------------------------ TUNING (artboard px, 1440 × 900) ------------------------------ */
const STEPS = [
  { key: "build", label: "Build", dotX: 579, labelX: 584 }, //  dotX = centre of the dot · labelX = centre of the name
  { key: "compose", label: "Compose", dotX: 674, labelX: 658 },
  { key: "interpret", label: "Interpret", dotX: 759, labelX: 752 },
  { key: "perform", label: "Perform", dotX: 833, labelX: 841 },
] as const;

const DASH_X = [631, 716, 791]; // centre of each dash (between two dots)
const DASH_W = 20;
const DASH_H = 2.5;

const DOT_Y = 103; //   centre of the dots
const LABEL_Y = 129; // centre of the names
const LABEL_SIZE = 14.5;
const LABEL_LINE = 18;
const DOT_BOX = 22; //  the svg box; the ring is about 20 px across inside it
const HIT_W = 70; //    clickable width of one step (dot + name)

export type HiwStep = (typeof STEPS)[number]["key"];
export type HiwStack = "phone" | "tablet";

/* ---------- the hand-drawn dots (same recipe and seeds as FABRICATION, drawn bigger) ---------- */
function rnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function blob(seed: number, r: number, wobble: number): string {
  const R = rnd(seed * 7919 + 13);
  const n = 9;
  const start = R() * Math.PI * 2;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * Math.PI * 2;
    const rr = r * (1 + (R() - 0.5) * wobble);
    pts.push([11 + Math.cos(a) * rr, 11 + Math.sin(a) * rr]);
  }
  const f = (v: number) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(
      p2[1] - (p3[1] - p1[1]) / 6
    )} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}
const RINGS: string[] = Array.from({ length: 12 }, (_, i) => blob(i + 1, 9.2, 0.1));
const FILLS: string[] = Array.from({ length: 12 }, (_, i) => blob(i + 1, 9.4, 0.1));

const cssVars = (vars: Record<string, string | number>): CSSProperties => vars as unknown as CSSProperties;

export default function HowItWorksNav({
  active = "build",
  stack = "phone",
  show = true,
}: {
  active?: HiwStep;
  stack?: HiwStack;
  show?: boolean;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const current = Math.max(0, STEPS.findIndex((s) => s.key === active));

  /* go to a step: jump to its page (instantly, no animation), keep keyboard focus on its dot */
  const goTo = (i: number, focus = false) => {
    const j = Math.min(STEPS.length - 1, Math.max(0, i));
    if (STEPS[j].key !== active) {
      document.querySelector<HTMLElement>(`[data-hiw-step="${STEPS[j].key}"]`)?.scrollIntoView({ block: "start" });
    }
    if (focus) rootRef.current?.querySelector<HTMLElement>(`[data-hwn-dot="${j}"]`)?.focus({ preventScroll: true });
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(current + 1, true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(current - 1, true);
    }
  };

  return (
    <nav
      ref={rootRef}
      className={`hwn hwn--${stack}${show ? "" : " is-hidden"}`}
      aria-label="How it works steps"
      aria-hidden={show ? undefined : true}
      onKeyDown={onKey}
    >
      <div className="hwn-row">
        {DASH_X.map((x, i) => (
          <span key={i} className="hwn-dash hwn-abs" aria-hidden="true" style={cssVars({ "--x": x, "--y": DOT_Y })} />
        ))}
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className={`hwn-step hwn-abs${i === current ? " is-on" : ""}`}
            data-hwn-dot={i}
            tabIndex={show ? 0 : -1}
            aria-current={i === current ? "step" : undefined}
            aria-label={`Step ${i + 1} of ${STEPS.length}: ${s.label}`}
            onClick={() => goTo(i)}
            style={cssVars({ "--x": s.dotX, "--y": DOT_Y, "--lx": s.labelX - s.dotX })}
          >
            <svg className="hwn-dot" viewBox="0 0 22 22" aria-hidden="true">
              <path className="hwn-ring" d={RINGS[i % RINGS.length]} />
              <path className="hwn-fill" d={FILLS[i % FILLS.length]} />
            </svg>
            <span className="hwn-label" aria-hidden="true">
              {s.label}
            </span>
          </button>
        ))}
      </div>
      <style>{CSS}</style>
    </nav>
  );
}

/* ---- phones / stacked pages: a row of four dots across the page, names under them ---- */
const stacked = (query: string, cls: string, margin: string) => `
@media ${query} {
  .hwn.${cls} { display: block; margin: ${margin}; }
  .hwn.${cls} .hwn-row { display: flex; justify-content: space-between; }
  .hwn.${cls} .hwn-abs { position: static; }
  .hwn.${cls} .hwn-dash { display: none; }
  .hwn.${cls} .hwn-step { flex: 1; width: auto; height: auto; padding: 8px 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .hwn.${cls} .hwn-step::before { display: none; }
  .hwn.${cls} .hwn-dot { position: static; width: 22px; height: 22px; }
  .hwn.${cls} .hwn-label { position: static; transform: none; font-size: 10px; line-height: 12px; text-align: center; }
}`;

/* ------------------------------- CSS (no transitions, no animation) ------------------------------- */
const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Comico&display=swap");
@font-face {
  font-family: "Comico"; font-style: normal; font-weight: 400; font-display: swap;
  src: local("Comico"), local("Comico Regular"), url("/fonts/Comico-Regular.woff2") format("woff2"), url("/fonts/Comico-Regular.ttf") format("truetype");
}

.hwn, .hwn-row { display: contents; }
.hwn.is-hidden .hwn-abs { visibility: hidden; }

/* placed by artboard coordinates: ax + x * k , y0 + y * k
   k = the page's artboard unit: --cu (Build / Compose / Environment / Characters) or --u (Interpret / Scene / Perform) */
.hwn-abs {
  --k: var(--cu, var(--u, 1px));
  position: absolute;
  left: calc(var(--ax, 0px) + var(--x, 0) * var(--k));
  top: calc(var(--y0, 0px) + var(--y, 0) * var(--k));
}

/* the three short dashes between the dots */
.hwn-dash {
  z-index: 4; width: calc(${DASH_W} * var(--k)); height: max(1.5px, calc(${DASH_H} * var(--k)));
  background: #000; border-radius: 2px; transform: translate(-50%, -50%); pointer-events: none;
}

/* one step = a zero-size button at the dot's centre; the dot and the name hang off it */
.hwn-step {
  z-index: 4; width: 0; height: 0; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; color: #000; overflow: visible;
  -webkit-tap-highlight-color: transparent;
}
.hwn-step::before { /* hit area: the dot AND its name */
  content: ""; position: absolute;
  left: calc((var(--lx) - ${HIT_W / 2}) * var(--k)); top: calc(-14 * var(--k));
  width: calc(${HIT_W} * var(--k)); height: calc(56 * var(--k));
}
.hwn-dot {
  position: absolute; left: calc(${-DOT_BOX / 2} * var(--k)); top: calc(${-DOT_BOX / 2} * var(--k));
  width: calc(${DOT_BOX} * var(--k)); height: calc(${DOT_BOX} * var(--k)); display: block; overflow: visible; border-radius: 50%;
}
.hwn-ring { fill: #fff; stroke: #000; stroke-width: 1.1; }
.hwn-fill { fill: #000; }
.hwn-step .hwn-fill { display: none; }
.hwn-step.is-on .hwn-ring { display: none; } /* current step = solid black dot */
.hwn-step.is-on .hwn-fill { display: block; }
.hwn-label {
  position: absolute; left: calc(var(--lx) * var(--k)); top: calc(${LABEL_Y - DOT_Y - LABEL_LINE / 2} * var(--k));
  transform: translateX(-50%); white-space: nowrap; color: #000;
  font-family: "Comico", "Familjen Grotesk", ui-sans-serif, system-ui, sans-serif;
  font-size: max(10px, calc(${LABEL_SIZE} * var(--k))); line-height: calc(${LABEL_LINE} * var(--k));
  font-weight: 400; font-synthesis: none; letter-spacing: .02em; text-transform: uppercase;
}
.hwn-step:focus-visible { outline: none; }
.hwn-step:focus-visible .hwn-dot { outline: 2px solid #000; outline-offset: 3px; }
${stacked("(max-width: 820px)", "hwn--phone", "0 16px 24px")}
${stacked("(max-width: 1099.98px), (max-height: 639.98px)", "hwn--tablet", "0 0 8px")}
`;