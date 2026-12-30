"use client";

import Image from "next/image";
import Link from "next/link";
import { Familjen_Grotesk } from "next/font/google";
import { useEffect, useRef } from "react";

/* ASSETS (black PNGs; CSS inverts them to white and the overlay uses mix-blend-mode: difference) */
const ICON_SMALL = "/projects/cursor-small.png"; // solid small flower
const ICON_BIG = "/projects/cursor-big.png"; // flower with diamond hole
const ICON_DIAMOND = "/projects/cursor-diamond.png"; // outlined diamond

const grotesk = Familjen_Grotesk({ subsets: ["latin"], weight: ["500"], display: "swap" });

/* PROJECTS – 4 vertical + 4 horizontal, alternating (V H V H …) */
type Project = {
  slug: string;
  title: string;
  orientation: "v" | "h";
  img: string;
  href: string;
  soon: boolean;
};

const LOCAL_IMAGES: Record<string, string> = {
  one: "/projects/project-one.jpg",
  two: "/projects/project-two.png",
  three: "/projects/project-three.png",
  four: "/projects/project-four.png",
  five: "/projects/project-five.png",
  six: "/projects/project-six2.png",
  seven: "/projects/project-seven.png",
  eight: "/projects/project-eight.png",
};

/* Which part of each photo stays visible when cropped (CSS object-position). Unlisted = centred. */
const IMAGE_POSITION: Record<string, string> = {
  one: "50% 90%", // keeps the base of the seesaw in view
  two: "50% 40%", // keeps the whole chair in view
};

/* These load first: they are on screen when the page opens */
const PRIORITY = ["one", "two", "three"];

/* COMING SOON: faded photo, centred label, not clickable. Delete a slug here to publish it. */
const COMING_SOON = ["three", "five", "seven"];
const COMING_SOON_LABEL = "COMING SOON";
const COMING_SOON_OPACITY = 0.85;

const PROJECTS: Project[] = [
  { slug: "one", title: "Project One", orientation: "v" },
  { slug: "two", title: "Project Two", orientation: "h" },
  { slug: "three", title: "Project Three", orientation: "v" },
  { slug: "four", title: "Project Four", orientation: "h" },
  { slug: "five", title: "Project Five", orientation: "v" },
  { slug: "six", title: "Project Six", orientation: "h" },
  { slug: "seven", title: "Project Seven", orientation: "v" },
  { slug: "eight", title: "Project Eight", orientation: "h" },
].map((p) => ({
  ...p,
  orientation: p.orientation as "v" | "h",
  img: LOCAL_IMAGES[p.slug],
  href: `/projects/${p.slug}`,
  soon: COMING_SOON.includes(p.slug),
}));

const N = PROJECTS.length;
/* three copies back to back → endless loop (we always rest in the middle copy) */
const LOOP = [...PROJECTS, ...PROJECTS, ...PROJECTS];

/* TUNING (frame sizes in --u, where 1u = 1vw capped by viewport height) */
const U_BASE = 45.7;
const V_W = 32;
const V_H = 41;
const H_W = 48;
const H_H = 27;
const EASE = 0.085; // slider smoothing (lower = floatier)
const WHEEL_SPEED = 1.15;
const PARALLAX = 1.12; // photo width relative to its frame (1 = no movement)
const LABEL = "OPEN PROJECT";
const SWIPE_HINT = "Swipe to rotate the carousel"; // phones only

/* AUTO-DRIFT: the carousel glides right to left on its own */
const AUTO_DRIFT = true;
const DRIFT_SPEED = 60; // px per second
const DRIFT_EASE = 0.06;
const DRIFT_RESUME_MS = 1400;

/* flower / diamond */
const ICON_PX = 24;
const SMALL_SCALE = 0.6;
const ROTATE_DEG = 180; // any multiple of 90 stays aligned
const LABEL_NUDGE_EM = 0.14;

/* enter timings */
const ENTER_MS = 1400;
const DIAMOND_IN_DELAY = 550;
const DIAMOND_IN_MS = 900;
const LABEL_IN_DELAY = 250;
const LABEL_IN_MS = 650;

/* leave timings */
const LEAVE_DELAY = 200;
const LEAVE_MS = 1800;
const DIAMOND_OUT_DELAY = 200;
const DIAMOND_OUT_MS = 600;
const LABEL_OUT_DELAY = 450;
const LABEL_OUT_MS = 550;
const SWAP_OUT_DELAY = 750;

/* DIAMOND GEOMETRY, measured from the 3000×3000 PNGs.
 * The diamond is parked where the flower's hole ends up after rotation and stretched to its size. */
const CANVAS = 3000;
const HOLE_C = { x: 1501.5, y: 1599 };
const HOLE_SZ = { w: 999, h: 1026 };
const DIA_C = { x: 1605, y: 1496.5 };
const DIA_SZ = { w: 1088, h: 1049 };
const OVERLAP = 1.012;

const RAD = (ROTATE_DEG * Math.PI) / 180;
const HX = HOLE_C.x / CANVAS - 0.5;
const HY = HOLE_C.y / CANVAS - 0.5;
const END_X = 0.5 + HX * Math.cos(RAD) - HY * Math.sin(RAD);
const END_Y = 0.5 + HX * Math.sin(RAD) + HY * Math.cos(RAD);
const QUARTER = Math.round(ROTATE_DEG / 90) % 2 === 1;
const D_SX = ((QUARTER ? HOLE_SZ.h : HOLE_SZ.w) / DIA_SZ.w) * OVERLAP;
const D_SY = ((QUARTER ? HOLE_SZ.w : HOLE_SZ.h) / DIA_SZ.h) * OVERLAP;
const D_TX = ((END_X - DIA_C.x / CANVAS) * 100).toFixed(3);
const D_TY = ((END_Y - DIA_C.y / CANVAS) * 100).toFixed(3);
const D_OX = (END_X * 100).toFixed(3);
const D_OY = (END_Y * 100).toFixed(3);
const D_IMG_OX = ((DIA_C.x / CANVAS) * 100).toFixed(3);
const D_IMG_OY = ((DIA_C.y / CANVAS) * 100).toFixed(3);

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const mod = (a: number, b: number) => ((a % b) + b) % b;

/* current translateY (px) of an element, even mid-animation */
const currentY = (el: HTMLElement) => {
  const t = getComputedStyle(el).transform;
  return !t || t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
};

export default function ProjectsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const api = useRef({
    centers: [] as number[],
    widths: [] as number[],
    loop: 0, // width of one full set of 8 frames
    f: 0, // current focus (track px at viewport centre)
    target: 0,
    raf: 0,
    active: N + 1,
    dragged: false,
    wake: () => {},
    goTo: (_i: number) => {},
  });

  /* ---------- slider engine ---------- */
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const s = api.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const drift = AUTO_DRIFT && !reduce;
    const moveImages = PARALLAX > 1 && !reduce;
    let vw = window.innerWidth;
    let last = 0;
    let snapTimer: number | undefined;

    let speed = 0;
    let hover = false;
    let holdUntil = 0;

    let down = false;
    let startX = 0;
    let startF = 0;
    let lastX = 0;
    let lastT = 0;
    let vel = 0;

    /* keep the focus inside the middle copy; shifting by exactly one loop is invisible */
    const wrap = () => {
      const L = s.loop;
      if (!L) return;
      const lo = s.centers[N] - L / 2;
      const hi = lo + L;
      while (s.f < lo) {
        s.f += L;
        s.target += L;
        startF += L;
      }
      while (s.f >= hi) {
        s.f -= L;
        s.target -= L;
        startF -= L;
      }
    };

    const nearest = (f: number) => {
      let best = 0;
      s.centers.forEach((c, i) => {
        if (Math.abs(c - f) < Math.abs(s.centers[best] - f)) best = i;
      });
      return best;
    };

    const snapPx = (t: number) => {
      const L = s.loop;
      if (!L) return t;
      const lo = s.centers[N] - L / 2;
      const m = mod(t - lo, L) + lo;
      return s.centers[nearest(m)] + (t - m);
    };

    const render = () => {
      track.style.transform = `translate3d(${vw / 2 - s.f}px,0,0)`;
      const L = s.loop;
      if (moveImages) {
        s.centers.forEach((c, i) => {
          const img = imgRefs.current[i];
          if (!img) return;
          let d = c - s.f;
          if (L) d = mod(d + L / 2, L) - L / 2;
          const w = s.widths[i] ?? 0;
          const p = clamp(d / (vw / 2 + w / 2), -1, 1);
          const maxShift = ((PARALLAX - 1) / 2) * w;
          img.style.transform = `translate3d(${(-p * maxShift).toFixed(2)}px,0,0)`;
        });
      }
      s.active = nearest(s.f);
    };

    const measure = () => {
      vw = section.clientWidth;
      const t0 = track.getBoundingClientRect().left;
      const rects = frameRefs.current.map((el) => el?.getBoundingClientRect());
      s.centers = rects.map((r) => (r ? r.left - t0 + r.width / 2 : 0));
      s.widths = rects.map((r) => r?.width ?? 0);
      s.loop = (s.centers[N] ?? 0) - (s.centers[0] ?? 0);
      s.f = s.target = s.centers[s.active] ?? 0;
      wrap();
      render();
      track.style.visibility = "visible";
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
      last = now;

      if (drift) {
        const paused = hover || down || now < holdUntil;
        const want = paused ? 0 : DRIFT_SPEED;
        speed += (want - speed) * (1 - Math.pow(1 - DRIFT_EASE, dt * 60));
        if (Math.abs(want - speed) < 0.05) speed = want;
        s.target += speed * dt;
      }

      const k = reduce ? 1 : 1 - Math.pow(1 - EASE, dt * 60);
      s.f += (s.target - s.f) * k;
      if (Math.abs(s.target - s.f) < 0.1) s.f = s.target;
      wrap();
      render();
      s.raf = drift || s.f !== s.target ? requestAnimationFrame(tick) : 0;
    };

    s.wake = () => {
      if (!s.raf) {
        last = performance.now();
        s.raf = requestAnimationFrame(tick);
      }
    };

    s.goTo = (i: number) => {
      s.target = s.centers[clamp(i, 0, s.centers.length - 1)];
      holdUntil = performance.now() + DRIFT_RESUME_MS;
      s.wake();
    };

    const snap = () => {
      s.target = snapPx(s.target);
      s.wake();
    };

    /* wheel / trackpad */
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      s.target += d * WHEEL_SPEED;
      holdUntil = performance.now() + DRIFT_RESUME_MS;
      s.wake();
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snap, 140);
    };

    /* drag / swipe */
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      down = true;
      s.dragged = false;
      startX = lastX = e.clientX;
      startF = s.target;
      lastT = performance.now();
      vel = 0;
    };
    const onDragMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) s.dragged = true;
      if (!s.dragged) return;
      const now = performance.now();
      vel = (lastX - e.clientX) / Math.max(now - lastT, 1);
      lastX = e.clientX;
      lastT = now;
      s.target = startF - dx;
      s.wake();
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      holdUntil = performance.now() + DRIFT_RESUME_MS;
      if (s.dragged) {
        s.target = snapPx(s.target + vel * 280);
        s.wake();
        window.setTimeout(() => (s.dragged = false), 0);
      }
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hover = true;
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hover = false;
    };

    const onKey = (e: KeyboardEvent) => {
      if (!section.matches(":hover")) return;
      if (e.key === "ArrowRight") s.goTo(s.active + 1);
      if (e.key === "ArrowLeft") s.goTo(s.active - 1);
    };

    s.active = N + 1;
    measure();
    s.wake();

    const ro = new ResizeObserver(measure);
    ro.observe(section);
    section.addEventListener("wheel", onWheel, { passive: false });
    section.addEventListener("pointerdown", onDown);
    section.addEventListener("pointerenter", onEnter);
    section.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      window.clearTimeout(snapTimer);
      ro.disconnect();
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("pointerdown", onDown);
      section.removeEventListener("pointerenter", onEnter);
      section.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const onFrameClick = (e: React.MouseEvent, i: number) => {
    const s = api.current;
    if (s.dragged) return e.preventDefault();
    if (!AUTO_DRIFT && i !== s.active) {
      e.preventDefault();
      s.goTo(i);
    }
  };

  /* label: enter rises from below, leave slides up and out; live position avoids jumps */
  const labelEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const a = e.currentTarget;
    const el = a.querySelector<HTMLElement>(".ps-label-in");
    if (!el) return;
    const h = el.offsetHeight;
    const y = currentY(el);
    const hidden = y >= h * 0.98 || y <= -h * 0.98;
    el.style.setProperty("--ly0", `${hidden ? h * 1.1 : y}px`);
    a.classList.remove("is-out", "is-in");
    void el.offsetWidth; // restart the animation
    a.classList.add("is-in");
  };

  const labelLeave = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const a = e.currentTarget;
    const el = a.querySelector<HTMLElement>(".ps-label-in");
    if (!el) return;
    const h = el.offsetHeight;
    const y = currentY(el);
    if (y >= h * 0.98) {
      a.classList.remove("is-in", "is-out");
      return;
    }
    el.style.setProperty("--ly0", `${y}px`);
    el.style.setProperty("--ly1", `${-h * 1.1}px`);
    a.classList.remove("is-in", "is-out");
    void el.offsetWidth;
    a.classList.add("is-out");
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      className={`ps-section ${grotesk.className} relative flex h-[100svh] min-h-[480px] items-center overflow-hidden bg-white`}
      style={{
        touchAction: "pan-y",
        ["--u" as string]: `min(1vw, calc((100svh - 140px) / ${U_BASE}))`,
      }}
    >
      <h2 className="sr-only">Projects</h2>

      {/* hidden until measured → no flash */}
      <div
        ref={trackRef}
        className="ps-track flex w-max items-center"
        style={{ willChange: "transform", visibility: "hidden" }}
      >
        {LOOP.map((p, i) => {
          const v = p.orientation === "v";
          const isMain = i >= N && i < N * 2; // only the middle copy is exposed to AT / keyboard
          const frameKey = `${p.slug}-${Math.floor(i / N)}`;
          const frameStyle = {
            width: `calc(var(--u) * ${v ? V_W : H_W})`,
            height: `calc(var(--u) * ${v ? V_H : H_H})`,
            ["--i" as string]: i % N,
          } as React.CSSProperties;

          /* resized and compressed by Next.js; "sizes" = frame width × PARALLAX */
          const photo = (
            <Image
              ref={(el) => {
                imgRefs.current[i] = el;
              }}
              src={p.img}
              alt={isMain ? p.title : ""}
              width={v ? 1100 : 1600}
              height={v ? 1600 : 900}
              sizes={v ? "36vw" : "54vw"}
              quality={85}
              loading="eager"
              fetchPriority={PRIORITY.includes(p.slug) ? "high" : "auto"}
              draggable={false}
              className="pointer-events-none absolute top-0 h-full max-w-none select-none object-cover"
              style={{
                width: `${PARALLAX * 100}%`,
                left: `${(PARALLAX - 1) * -50}%`,
                objectPosition: IMAGE_POSITION[p.slug] ?? "center center",
                willChange: PARALLAX > 1 ? "transform" : undefined,
                opacity: p.soon ? COMING_SOON_OPACITY : 1,
              }}
            />
          );

          if (p.soon) {
            return (
              <div
                key={frameKey}
                ref={(el) => {
                  frameRefs.current[i] = el;
                }}
                role="group"
                aria-label={`${p.title}: ${COMING_SOON_LABEL.toLowerCase()}`}
                aria-hidden={isMain ? undefined : true}
                className="ps-frame ps-soon relative block shrink-0 cursor-default select-none overflow-hidden bg-white"
                style={frameStyle}
              >
                {photo}
                <span className="ps-soon-label">{COMING_SOON_LABEL}</span>
              </div>
            );
          }

          return (
            <Link
              key={frameKey}
              href={p.href}
              ref={(el) => {
                frameRefs.current[i] = el;
              }}
              aria-label={`Open project: ${p.title}`}
              aria-hidden={isMain ? undefined : true}
              tabIndex={isMain ? undefined : -1}
              draggable={false}
              onClick={(e) => onFrameClick(e, i)}
              onPointerEnter={labelEnter}
              onPointerLeave={labelLeave}
              className="ps-frame relative block shrink-0 overflow-hidden bg-[#efefef]"
              style={frameStyle}
            >
              {photo}

              <div className="ps-hover" aria-hidden="true">
                <div className="ps-icon">
                  <div className="ps-flower">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="ps-solid" src={ICON_SMALL} alt="" draggable={false} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="ps-big" src={ICON_BIG} alt="" draggable={false} />
                  </div>
                  <div className="ps-diamond">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ICON_DIAMOND} alt="" draggable={false} />
                  </div>
                </div>
                <span className="ps-label">
                  <span className="ps-label-in">{LABEL}</span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Phone layout only: swipe hint below the carousel */}
      <p className="ps-hint">{SWIPE_HINT}</p>

      <style>{`
        .ps-frame:focus { outline: none; }
        .ps-frame:focus-visible { outline: 2px solid #000; outline-offset: -2px; }

        .ps-soon-label {
          position: absolute; inset: 0; z-index: 2;
          display: flex; align-items: center; justify-content: center;
          padding-left: .02em;
          pointer-events: none; white-space: nowrap; text-align: center;
          font-size: 12px; line-height: 1.5; font-weight: 500;
          letter-spacing: .02em; text-transform: uppercase;
          color: #000;
        }

        .ps-hover {
          position: absolute; left: 50%; top: 50%; width: 0; height: 0;
          z-index: 2; pointer-events: none;
          color: #fff; mix-blend-mode: difference;
        }

        .ps-icon { position: absolute; left: -${ICON_PX / 2}px; top: -${ICON_PX / 2}px; width: ${ICON_PX}px; height: ${ICON_PX}px; }
        .ps-icon img {
          position: absolute; inset: 0; width: 100%; height: 100%;
          filter: invert(1); user-select: none; -webkit-user-drag: none;
        }

        .ps-flower {
          position: absolute; inset: 0;
          transform-origin: 50% 50%;
          transform: scale(${SMALL_SCALE}) rotate(0deg);
          transition: transform ${LEAVE_MS}ms cubic-bezier(.4,0,.2,1) ${LEAVE_DELAY}ms;
          will-change: transform;
        }
        .ps-solid { opacity: 1; transition: opacity .25s ease ${SWAP_OUT_DELAY}ms; }
        .ps-big   { opacity: 0; transition: opacity .25s ease ${SWAP_OUT_DELAY}ms; }

        .ps-diamond {
          position: absolute; inset: 0;
          transform-origin: ${D_OX}% ${D_OY}%;
          transform: scale(0);
          transition: transform ${DIAMOND_OUT_MS}ms cubic-bezier(.4,0,.2,1) ${DIAMOND_OUT_DELAY}ms;
          will-change: transform;
        }
        .ps-diamond img {
          transform-origin: ${D_IMG_OX}% ${D_IMG_OY}%;
          transform: translate(${D_TX}%, ${D_TY}%) scale(${D_SX.toFixed(4)}, ${D_SY.toFixed(4)});
        }

        .ps-label {
          position: absolute; left: ${ICON_PX / 2 + 8}px; top: 0;
          transform: translateY(calc(-50% - ${LABEL_NUDGE_EM}em));
          display: block; overflow: hidden; white-space: nowrap;
          font-size: 12px; line-height: 1.5; font-weight: 500;
          letter-spacing: .02em; text-transform: uppercase;
        }
        .ps-label-in { display: block; transform: translateY(110%); }

        @keyframes ps-lab-in  { from { transform: translateY(var(--ly0, 110%)); } to { transform: translateY(0); } }
        @keyframes ps-lab-out { from { transform: translateY(var(--ly0, 0px)); }  to { transform: translateY(var(--ly1, -110%)); } }
        .ps-frame.is-in  .ps-label-in { animation: ps-lab-in  ${LABEL_IN_MS}ms cubic-bezier(.22,1,.36,1) ${LABEL_IN_DELAY}ms both; }
        .ps-frame.is-out .ps-label-in { animation: ps-lab-out ${LABEL_OUT_MS}ms cubic-bezier(.45,0,.2,1) ${LABEL_OUT_DELAY}ms both; }

        @media (hover: hover) and (pointer: fine) {
          .ps-frame:hover .ps-flower {
            transform: scale(1) rotate(${ROTATE_DEG}deg);
            transition: transform ${ENTER_MS}ms cubic-bezier(.22,1,.36,1);
          }
          .ps-frame:hover .ps-solid { opacity: 0; transition: opacity .3s ease ${DIAMOND_IN_DELAY - 50}ms; }
          .ps-frame:hover .ps-big   { opacity: 1; transition: opacity .3s ease ${DIAMOND_IN_DELAY - 50}ms; }
          .ps-frame:hover .ps-diamond {
            transform: scale(1);
            transition: transform ${DIAMOND_IN_MS}ms cubic-bezier(.22,1,.36,1) ${DIAMOND_IN_DELAY}ms;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ps-flower, .ps-diamond, .ps-solid, .ps-big { transition-duration: .01s !important; transition-delay: 0s !important; }
          .ps-frame.is-in .ps-label-in, .ps-frame.is-out .ps-label-in { animation-duration: .01s !important; animation-delay: 0s !important; }
        }

        /* ───── PHONE LAYOUT (portrait, below 768px) ───── */
        .ps-hint { display: none; }

        @media (max-width: 767px) and (orientation: portrait) {
          .ps-hint {
            display: block;
            position: absolute; left: 0; right: 0;
            bottom: calc(10.7% - 10px); /* line centre sits on the marked spot */
            margin: 0; padding: 0 16px;
            pointer-events: none; user-select: none; -webkit-user-select: none;
            text-align: center; white-space: nowrap;
            font-size: clamp(11px, 3.5vw, 15px);
            line-height: 20px;
            color: #555252;
          }
        }
      `}</style>
    </section>
  )
}
