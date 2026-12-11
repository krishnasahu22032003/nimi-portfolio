"use client";

/* components/HowItWorksNav.tsx
 *
 * BUILD · COMPOSE · INTERPRET · PERFORM — the same look as the FABRICATION timeline (project 1):
 *   · small hand-drawn dots: white ring = other steps · solid black = the CURRENT step
 *   · thin grey line joining the dots
 *   · Comico, 10px, uppercase names centred under the dots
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
  { key: "build", label: "Build" },
  { key: "compose", label: "Compose" },
  { key: "interpret", label: "Interpret" },
  { key: "perform", label: "Perform" },
] as const;

const DOT_PITCH = 100; // centre of one dot → centre of the next (same as FABRICATION)
const CENTER_X = 720; //  the row is centred on the 1440 page
const DOT_Y = 104; //     centre of the dots = centre of the page title line

const dotX = (i: number) => CENTER_X + (i - (STEPS.length - 1) / 2) * DOT_PITCH;

export type HiwStep = (typeof STEPS)[number]["key"];
export type HiwStack = "phone" | "tablet";

/* ---------- the hand-drawn dots of FABRICATION (same code, same seeds, same size) ---------- */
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
const RINGS: string[] = Array.from({ length: 12 }, (_, i) => blob(i + 1, 7.4, 0.12));
const FILLS: string[] = Array.from({ length: 12 }, (_, i) => blob(i + 1, 5.4, 0.12));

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
        <span
          className="hwn-line hwn-abs"
          aria-hidden="true"
          style={cssVars({ "--x": dotX(0), "--y": DOT_Y, "--w": dotX(STEPS.length - 1) - dotX(0) })}
        />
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
            style={cssVars({ "--x": dotX(i), "--y": DOT_Y - 15 })}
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
  .hwn.${cls} .hwn-line { display: none; }
  .hwn.${cls} .hwn-step { flex: 1; width: auto; height: auto; padding: 8px 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .hwn.${cls} .hwn-step::before { display: none; }
  .hwn.${cls} .hwn-dot { position: static; width: 21px; height: 22px; }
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

/* the grey timeline line, behind the dots */
.hwn-line { z-index: 3; width: calc(var(--w) * var(--k)); height: 1px; background: #d6d6d6; pointer-events: none; }

/* one step = a zero-size button at the dot's centre; the dot and the name hang off it */
.hwn-step {
  z-index: 4; width: 0; height: 0; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; color: #000; overflow: visible;
  -webkit-tap-highlight-color: transparent;
}
.hwn-step::before { /* hit area: the dot AND its name */
  content: ""; position: absolute; left: calc(-35 * var(--k)); top: calc(-8 * var(--k)); width: calc(70 * var(--k)); height: calc(56 * var(--k));
}
.hwn-dot {
  position: absolute; left: calc(-10.5 * var(--k)); top: calc(4 * var(--k));
  width: calc(21 * var(--k)); height: calc(22 * var(--k)); display: block; overflow: visible; border-radius: 50%;
}
.hwn-ring { fill: #fff; stroke: #000; stroke-width: 1.15; }
.hwn-fill { fill: #000; }
.hwn-step .hwn-fill { display: none; }
.hwn-step.is-on .hwn-ring { display: none; } /* current step = solid black dot */
.hwn-step.is-on .hwn-fill { display: block; }
.hwn-label {
  position: absolute; left: 0; top: calc(34 * var(--k));
  transform: translateX(-50%); white-space: nowrap; color: #000;
  font-family: "Comico", "Familjen Grotesk", ui-sans-serif, system-ui, sans-serif;
  font-size: max(10px, calc(10 * var(--k))); line-height: calc(14 * var(--k));
  font-weight: 400; font-synthesis: none; letter-spacing: .02em; text-transform: uppercase;
}
.hwn-step:focus-visible { outline: none; }
.hwn-step:focus-visible .hwn-dot { outline: 2px solid #000; outline-offset: 3px; }
${stacked("(max-width: 820px)", "hwn--phone", "0 16px 24px")}
${stacked("(max-width: 1099.98px), (max-height: 639.98px)", "hwn--tablet", "0 0 8px")}
`;