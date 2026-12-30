"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import BotanicalBreeze from "./BotanicalBreeze";

/* -------------------------------------------------------------------------
 * ASSETS – copy the /hero folder into  public/hero
 *
 * All layers are cut from the 1200 × 1200 illustration, flattened to be fully
 * opaque (the original watercolour alpha caused ghosting and white slivers).
 *
 *   toolbox      toolbox                      static, never rocks
 *   tape         tape measure                 static, never rocks
 *   base         girl, bench, rocker, hands   rocks with the bench
 *   phone        phone only                   rings
 *   paint        canvas only                  pops
 *   drill        drill only                   vibrates (a static copy sits
 *                                             underneath so no gap can show)
 *   phone-over   fingers in front of phone    static
 *   paint-over   hand + brush in front        static (blinks with the canvas)
 *
 * x / y / w / h = where each cropped PNG sits in the 1200 × 1200 artwork.
 * ---------------------------------------------------------------------- */
const L = {
  /* toolbox + tape sit on the floor, well clear of the bench shadow even at
     full tilt (they were moved outwards from the original artwork) */
  toolbox: { src: "/hero/Girl2-toolbox.png", x: -80, y: 933, w: 275, h: 236 },
  tape: { src: "/hero/Girl2-tape.png", x: 916, y: 1146, w: 313, h: 108 },
  base: { src: "/hero/Girl2-base.png", x: 183, y: 296, w: 1012, h: 904 },
  phone: { src: "/hero/Girl2-phone.png", x: 296, y: 279, w: 138, h: 217 },
  paint: { src: "/hero/Girl2-paint.png", x: 848, y: 304, w: 287, h: 255 },
  drill: { src: "/hero/Girl2-drill.png", x: 538, y: 587, w: 318, h: 211 },
  phoneOver: { src: "/hero/Girl2-phone-over.png", x: 312, y: 348, w: 55, h: 94 },
  paintOver: { src: "/hero/Girl2-paint-over.png", x: 840, y: 294, w: 176, h: 147 },
} as const;

type LayerKey = keyof typeof L;

/* Bounding box of the whole drawing at rest (artwork px). The visible window
   is cut to exactly this, so the drawing is centred in the frame. */
/* size of the whole drawing, scaled around its own centre (1 = previous size) */
const ART_SCALE = 0.94;
const COMP = { x: -80, y: 279, w: 1309, h: 975 };

const box = (k: LayerKey): React.CSSProperties => ({
  left: `${(L[k].x / 1200) * 100}%`,
  top: `${(L[k].y / 1200) * 100}%`,
  width: `${(L[k].w / 1200) * 100}%`,
  height: `${(L[k].h / 1200) * 100}%`,
});

/* -------------------------------------------------------------------------
 * TUNING
 * ---------------------------------------------------------------------- */
const LABEL_SIZE = 16; // cursor label, px (design brief: 14 or 16 – change here)
const MAX_TILT = 7; // degrees the bench rocks at the screen edges
const MAX_SHIFT = 3.2; // % of artwork width the rocker rolls sideways
const STIFFNESS = 70; // spring: higher = snappier
const DAMPING = 9; // spring: lower = more bounce
const PIVOT = "55% 90%"; // rocker pivot (bottom centre of the runner)
const SWIPE_HINT = "Swipe your finger left to right to move the seesaw"; // phones only

type Id = "about" | "contact" | "projects";

/* ───── CUE TEST ─────
   CUE_MODE "blink" = the WHOLE object fades down and back up (only BLINK_TARGETS blink)
   CUE_MODE "glow"  = the earlier outline glow on all three objects
   BLINK_TARGETS: which object(s) blink.
     "about" = painting · "contact" = phone · "projects" = drill */
const CUE_MODE: "blink" | "glow" = "blink";
const BLINK_TARGETS: Id[] = ["about", "contact", "projects"];
const BLINK_MIN = 0.25; // lowest opacity of a blink (0 = fully vanishes, 1 = no blink)
/* the brush (front layer) blinks together with the painting, so no patch is left behind.
   Set to false if you only want the canvas to blink. */
const BLINK_BRUSH = true;

/* Timeline: wait CUE_DELAY → cue for CUE_MS → rest for CUE_GAP → cue again → … */
const CUE_DELAY = 6500; // ms after landing before the first round (6–7 s)
const CUE_MS = 3500; //    ms each round lasts (3–4 s)
const CUE_GAP = 15000; //  ms of calm between rounds (was 6000)
const CUE_PULSES = 3; //   blinks (or glow pulses) inside each round

/* -------------------------------------------------------------------------
 * HOTSPOTS – invisible hit areas (artwork px) around object + hand
 * ---------------------------------------------------------------------- */
type Pt = [number, number];

const toClip = (pts: Pt[]) =>
  `polygon(${pts
    .map(([x, y]) => `${(x / 12).toFixed(2)}% ${(y / 12).toFixed(2)}%`)
    .join(",")})`;

const HOTSPOTS: { id: Id; label: string; aria: string; href: string; clip: string }[] = [
  {
    id: "about",
    label: "About Me",
    aria: "About me",
    href: "/about",
    clip: toClip([
      [838, 292], [962, 305], [968, 352], [1140, 362], [1146, 470], [1100, 560],
      [935, 535], [925, 495], [935, 470], [990, 440], [985, 400], [900, 392], [868, 345],
    ]),
  },
  {
    id: "contact",
    label: "Contact",
    aria: "Contact",
    href: "/contact",
    clip: toClip([
      [300, 274], [442, 274], [442, 415], [420, 500], [335, 500], [322, 470],
      [285, 462], [268, 415], [290, 360], [303, 330],
    ]),
  },
  {
    id: "projects",
    label: "Projects",
    aria: "Projects",
    href: "/projects",
    clip: toClip([
      [565, 586], [640, 586], [700, 626], [742, 690], [862, 742], [866, 784],
      [745, 732], [700, 746], [655, 752], [615, 802], [536, 800], [536, 760],
      [556, 735], [560, 675],
    ]),
  },
];

const ACTIVE_CLASS: Record<Id, string> = {
  about: "hs-pop",
  contact: "hs-ring",
  projects: "hs-drill",
};

/* drill-bit sparks (px travel, stagger in s) */
const SPARKS = [
  { dx: 26, dy: -22, d: 0 },
  { dx: 34, dy: -6, d: 0.12 },
  { dx: 20, dy: -34, d: 0.24 },
  { dx: 38, dy: 10, d: 0.08 },
  { dx: 12, dy: -28, d: 0.32 },
  { dx: 30, dy: -16, d: 0.18 },
];

/* -------------------------------------------------------------------------
 * COMPONENT
 * ---------------------------------------------------------------------- */
export default function MoveAroundSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const rockRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState<Id | null>(null);
  const [cue, setCue] = useState(false);

  const label = HOTSPOTS.find((h) => h.id === active)?.label ?? "Move around";

  /* Real visible height. Some mobile browsers report 100svh taller than what is
     actually on screen, which pushes the bottom of the section under the toolbar.
     --app-h is only read by the phone layout. We keep the smallest height seen for
     the current width, so the drawing doesn't resize while the toolbar moves. */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let width = 0;
    let height = 0;
    const fit = () => {
      if ((window.visualViewport?.scale ?? 1) > 1.01) return; // ignore pinch zoom
      const w = window.innerWidth;
      const h = window.innerHeight;
      height = w !== width ? h : Math.min(height, h);
      width = w;
      section.style.setProperty("--app-h", `${height}px`);
    };

    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  /* Repeating cue, driven by ONE timer. It writes a single value (--cue, 0…1)
     on the section; the blink / glow reads it.
     First round after CUE_DELAY, each round lasts CUE_MS, then a rest of
     CUE_GAP, then it starts again. */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let timer = 0;
    let raf = 0;
    const set = (v: number) => section.style.setProperty("--cue", v.toFixed(3));

    const startRound = () => {
      setCue(true);
      const t0 = performance.now();
      const frame = (now: number) => {
        const k = Math.min((now - t0) / CUE_MS, 1);
        /* 0 → 1 → 0, repeated CUE_PULSES times; starts and ends at 0 */
        set(0.5 - 0.5 * Math.cos(2 * Math.PI * CUE_PULSES * k));
        if (k < 1) raf = requestAnimationFrame(frame);
        else endRound();
      };
      raf = requestAnimationFrame(frame);
    };

    const endRound = () => {
      set(0);
      setCue(false);
      timer = window.setTimeout(startRound, CUE_GAP);
    };

    set(0);
    timer = window.setTimeout(startRound, CUE_DELAY);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const rock = rockRef.current;
    const cursor = cursorRef.current;
    if (!section || !rock || !cursor) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = 0; // −1 (left) … 1 (right)
    let x = 0;
    let v = 0;
    let raf = 0;
    let last = 0;
    let inside = false;

    const render = () => {
      rock.style.transform = `translate3d(${x * MAX_SHIFT}%,0,0) rotate(${x * MAX_TILT}deg)`;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000 || 0.016, 0.034);
      last = now;
      v += (STIFFNESS * (target - x) - DAMPING * v) * dt;
      x += v * dt;
      render();

      if (Math.abs(target - x) < 0.0005 && Math.abs(v) < 0.0005) {
        x = target;
        v = 0;
        render();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      inside = false;
      target = 0;
      cursor.style.opacity = "0";
      if (reduce) {
        x = 0;
        render();
      } else {
        wake();
      }
    };

    /* Window-level listener so nothing layered on top can swallow movement.
       Only reacts while the pointer is over this section. */
    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      const inRect =
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom;

      /* The fixed header (and mobile menu) sit on top of this section, so the
         pointer can be inside the section's box while hovering the nav.
         Treat that as "outside": no custom cursor, no label, no rocking. */
      const onChrome = !!(e.target as Element | null)?.closest?.("header, nav");
      const over = inRect && !onChrome;

      if (!over) {
        if (inside) onLeave();
        return;
      }
      inside = true;

      /* left half rocks left, right half rocks right; tanh keeps the centre
         calm and reaches full tilt near the edges */
      const nx = (e.clientX - r.left) / r.width;
      target = Math.tanh((nx - 0.5) * 6);

      if (reduce) {
        x = target;
        render();
      } else {
        wake();
      }

      if (e.pointerType === "mouse") {
        cursor.style.opacity = "1";
        cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const engage = (id: Id) => setActive(id);

  /* one image layer */
  const layer = (k: LayerKey, extra = "", style: React.CSSProperties = {}) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={L[k].src}
      alt=""
      draggable={false}
      decoding="async"
      className={`pointer-events-none absolute select-none ${extra}`}
      style={{ ...box(k), ...style }}
    />
  );

  /* moving layer of an object: pops / rings / vibrates only while active.
     While a cue round is running (and the object isn't hovered) it blinks
     (whole object) or glows (outline), reading the shared --cue value. */
  const mover = (k: "phone" | "paint" | "drill", id: Id, origin: string) => {
    const cueing =
      cue && active !== id && (CUE_MODE === "glow" || BLINK_TARGETS.includes(id));
    return layer(
      k,
      `hs-layer ${active === id ? ACTIVE_CLASS[id] : cueing ? (CUE_MODE === "blink" ? "hs-blink" : "hs-cue") : ""}`,
      { transformOrigin: origin }
    );
  };

  /* The drill has a static copy underneath so no gap shows while it vibrates.
     That copy would hide a drill blink, so it is skipped while the drill blinks. */
  const drillBlinking = cue && CUE_MODE === "blink" && BLINK_TARGETS.includes("projects") && active !== "projects";

  /* The brush (front layer) blinks together with the canvas, so its tip doesn't stay solid. */
  const brushBlinking =
    BLINK_BRUSH && cue && CUE_MODE === "blink" && BLINK_TARGETS.includes("about") && active !== "about";

  return (
    <section
      id="explore"
      ref={sectionRef}
      className="hs-section relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-white pt-[var(--header)] pb-8 [--header:72px] sm:[--header:84px]"
      style={{ touchAction: "pan-y" }}
    >
      <h2 className="sr-only">Explore: projects, about me, contact</h2>
      <div className="hs-plants">
        <BotanicalBreeze />
      </div>

      {/* Visible window – cut to the drawing's own bounding box (COMP) so the
          whole illustration sits centred in the frame */}
      <div
        className="hs-frame relative"
        style={
          {
            /* how far the drawing sits below centre */
            "--drop": "min(40px, 4.6svh)",
            transform: `translateY(var(--drop)) scale(${ART_SCALE})`,
            "--art": `min(calc(92vw * ${1200 / COMP.w}), calc((100svh - var(--header) - 48px) * ${1200 / COMP.h}), 920px)`,
            width: `calc(var(--art) * ${COMP.w / 1200})`,
            height: `calc(var(--art) * ${COMP.h / 1200})`,
          } as React.CSSProperties
        }
      >
        <div
          className="hs-art absolute aspect-square"
          style={{
            width: "var(--art)",
            left: `calc(var(--art) * ${-COMP.x / 1200})`,
            top: `calc(var(--art) * ${-COMP.y / 1200})`,
          }}
        >
          {/* Everything inside rocks together: bench, girl, hands, objects */}
          <div
            ref={rockRef}
            className="absolute inset-0"
            style={{ transformOrigin: PIVOT, willChange: "transform" }}
          >
            {/* Girl, bench, rocker, hands (objects removed) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={L.base.src}
              alt="Nimi at work on a rocking bench, with six arms holding a phone, a paintbrush and palette, a drill, a toolbox and a tape measure"
              draggable={false}
              decoding="async"
              className="pointer-events-none absolute select-none"
              style={box("base")}
            />

            {/* Static copy of the drill: guarantees no gap shows while it vibrates */}
            {!drillBlinking && layer("drill")}

            {/* Moving objects */}
            {mover("phone", "contact", "41% 65%")}
            {mover("paint", "about", "49% 49%")}
            {mover("drill", "projects", "50% 51%")}

            {/* Fingers + brush stay in front and never move (the brush blinks with the canvas) */}
            {layer("phoneOver")}
            {layer("paintOver", brushBlinking ? "hs-blink" : "")}

            {/* Drill bit: glow + sparks */}
            {active === "projects" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <span
                  className="hs-glow absolute"
                  style={{
                    left: "70.4%",
                    top: "63.5%",
                    width: "calc(var(--art) * 0.034)",
                    height: "calc(var(--art) * 0.034)",
                  }}
                />
                {SPARKS.map((s, i) => (
                  <span
                    key={i}
                    className="hs-spark absolute h-[3px] w-[3px] rounded-full"
                    style={
                      {
                        left: "70.4%",
                        top: "63.5%",
                        "--dx": `${s.dx}px`,
                        "--dy": `${s.dy}px`,
                        animationDelay: `${s.d}s`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Invisible click areas */}
            {HOTSPOTS.map((h) => (
              <Link
                key={h.id}
                href={h.href}
                aria-label={h.aria}
                onPointerEnter={() => engage(h.id)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => engage(h.id)}
                onBlur={() => setActive(null)}
                draggable={false}
                className="absolute inset-0 block outline-none"
                style={{ clipPath: h.clip }}
              />
            ))}
          </div>

          {/* Toolbox + tape measure: static, in front of the shadow, never rock */}
          {layer("toolbox", "hs-toolbox", { transform: "scale(0.94)" })}
          {/* tape position is set by .hs-tape in the styles below */}
          {layer("tape", "hs-tape")}
        </div>
      </div>

      {/* Phone layout only: toolbox + tape on one floor line, swipe hint below */}
      <div className="hs-dock pointer-events-none select-none">
        <div className="hs-dock-tools">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={L.toolbox.src}
            alt=""
            width={L.toolbox.w}
            height={L.toolbox.h}
            draggable={false}
            className="hs-dock-toolbox"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={L.tape.src}
            alt=""
            width={L.tape.w}
            height={L.tape.h}
            draggable={false}
            className="hs-dock-tape"
          />
        </div>
        <p className="hs-hint">{SWIPE_HINT}</p>
      </div>

      {/* Custom cursor: arrow + plain label underneath. No box, no border. */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="hs-cursor pointer-events-none fixed left-0 top-0 z-[10000] opacity-0 transition-opacity duration-200"
      >
        <svg width="20" height="22" viewBox="0 0 20 22" fill="none" className="block">
          <path
            d="M2 1.5v16.2l4.2-3.9 2.9 6.1 2.7-1.3-2.9-5.9 5.9-.3L2 1.5Z"
            fill="#000"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        <span
          key={label}
          className="hs-label absolute left-[10px] top-[26px] m-0 whitespace-nowrap font-normal leading-[1.4] text-[#555252]"
          style={{ fontSize: LABEL_SIZE }}
        >
          {label}
        </span>
      </div>

      <style>{`
        /* measuring tape: cancels the drop; on wide screens it moves right and up,
           clear of the rocker. % = share of the tape's own width / height. */
        .hs-tape { transform: translateY(calc(-1 * var(--drop))) scale(.94); }
        @media (min-width: 1024px) and (min-aspect-ratio: 8/5) {
          .hs-tape { transform: translate(102%, calc(-209% - var(--drop))) scale(.94); }
        }

        .hs-cursor { display: none; }
        @media (pointer: fine) {
          .hs-section, .hs-section a { cursor: none; }
          .hs-cursor { display: block; }
        }

        /* soft halo keeps the plain text legible over the artwork without a box */
        .hs-label {
          text-shadow: 0 0 6px #fff, 0 0 3px #fff;
          animation: hs-fade .16s ease-out both;
        }
        @keyframes hs-fade { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: none; } }

        .hs-layer { transition: transform .45s cubic-bezier(.34,1.56,.64,1); will-change: transform; }

        /* About: canvas pops forward (brush + hand stay put) */
        .hs-pop { transform: scale(1.08) rotate(-1.2deg); }

        /* Contact: phone rings, fingers stay put */
        .hs-ring { animation: hs-ring 1s ease-in-out infinite; }
        @keyframes hs-ring {
          0%, 60%, 100% { transform: scale(1.04) rotate(0deg); }
          8%  { transform: scale(1.04) rotate(-5deg); }
          16% { transform: scale(1.04) rotate(5deg); }
          24% { transform: scale(1.04) rotate(-4deg); }
          32% { transform: scale(1.04) rotate(4deg); }
          42% { transform: scale(1.04) rotate(-2deg); }
          50% { transform: scale(1.04) rotate(1.5deg); }
        }

        /* Projects: drill vibrates, hand stays put */
        .hs-drill { animation: hs-drill .09s linear infinite; }
        @keyframes hs-drill {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(-1.2px, .8px) rotate(.25deg); }
          50% { transform: translate(1px, -.8px) rotate(0deg); }
          75% { transform: translate(-.8px, -1px) rotate(-.25deg); }
        }
        .hs-glow {
          transform: translate(-50%, -50%);
          border-radius: 9999px;
          background: radial-gradient(circle, #fff6c2 0%, #ffd35a 35%, rgba(255,138,31,.55) 60%, rgba(255,138,31,0) 75%);
          animation: hs-flicker .16s ease-in-out infinite alternate;
        }
        @keyframes hs-flicker { from { opacity: .75; scale: .85; } to { opacity: 1; scale: 1.25; } }
        .hs-spark {
          background: #ffb02e;
          box-shadow: 0 0 6px 1px rgba(255,138,31,.9);
          animation: hs-spark .5s ease-out infinite;
        }
        @keyframes hs-spark {
          0% { opacity: 1; transform: translate(0, 0) scale(1); }
          100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.3); }
        }

        /* BLINK: the whole object fades down to ${BLINK_MIN} opacity and back.
           --cue (0…1) is written by ONE timer on the section. */
        .hs-blink {
          opacity: calc(1 - ${1 - BLINK_MIN} * var(--cue, 0));
        }

        /* GLOW: a faint warm glow that traces the object's own outline. */
        .hs-cue {
          filter:
            drop-shadow(0 0 calc(var(--art) * .003 * var(--cue, 0)) rgba(255,196,92,calc(.85 * var(--cue, 0))))
            drop-shadow(0 0 calc(var(--art) * .009 * var(--cue, 0)) rgba(255,168,56,calc(.5 * var(--cue, 0))));
        }

        @media (prefers-reduced-motion: reduce) {
          .hs-ring, .hs-drill, .hs-glow, .hs-spark, .hs-label { animation: none; }
          .hs-spark { display: none; }
        }

        /* ───── PHONE LAYOUT (portrait, below 768px) ───── */
        .hs-plants { display: contents; }
        .hs-dock { display: none; }

        @media (max-width: 767px) and (orientation: portrait) {
          .hs-plants { display: block; position: absolute; inset: 0; pointer-events: none; transform: translateY(-64px); }

          /* one screen tall: header, girl, tools, hint (top to bottom) */
          .hs-section.hs-section {
            --tool: clamp(72px, 22vw, 104px); /* toolbox width */
            flex-direction: column;
            justify-content: flex-start;
            height: var(--app-h, 100svh);
            min-height: var(--app-h, 100svh);
            padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px));
          }

          /* frame fits the girl and bench only; auto margins centre her
             between the header and the tools */
          .hs-frame {
            --art: min(calc(96vw * 1200 / 1012), calc((var(--app-h, 100svh) - var(--header) - var(--tool) * .86 - 112px) * 1200 / 921), 920px) !important;
            width: calc(var(--art) * 1012 / 1200) !important;
            height: calc(var(--art) * 921 / 1200) !important;
            transform: none !important;
            flex-shrink: 0;
            margin: auto 0;
          }
          .hs-art {
            left: calc(var(--art) * -183 / 1200) !important;
            top: calc(var(--art) * -279 / 1200) !important;
          }

          /* the artwork-positioned copies are replaced by the dock */
          .hs-toolbox, .hs-tape { display: none; }

          .hs-dock { display: block; position: relative; width: 100%; flex-shrink: 0; }
          .hs-dock-tools {
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            padding: 0 24px;
          }
          .hs-dock-toolbox { width: var(--tool); height: auto; }
          .hs-dock-tape { width: calc(var(--tool) * 1.35); height: auto; }

          /* one line on every phone width */
          .hs-hint {
            margin: 20px 0 0;
            padding: 0 16px;
            text-align: center;
            white-space: nowrap;
            font-size: clamp(11px, 3.5vw, 15px);
            line-height: 20px;
            color: #555252;
          }
        }
      `}</style>
    </section>
  );
}