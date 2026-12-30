"use client";
/* Contact page · Canva pages 137–138 (numbers are Canva px on 1440 × 900) */
/* eslint-disable @next/next/no-img-element */
import { Familjen_Grotesk } from "next/font/google";
import { useEffect, useRef } from "react";
import BackArrow from "./BackArrow";

const font = Familjen_Grotesk({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

const EMAIL = "work.nimidesai@gmail.com";
const PHONE = "+919909983363";
const INSTAGRAM = "https://www.instagram.com/nimi.desaii?dmpr=MTEwb2QyYXdmeXVzNg%3D%3D&utm_source=qr";
const LINKEDIN = "https://www.linkedin.com/in/nimidesai/?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_contact_details%3Byn6vvjaEQFK9KUqg%2BpbL6Q%3D%3D";

/* ───── TUNING ───── */
const START_DELAY = 1400; // ms the painting stays still before they lift off
const TAKE_OFF = 4.5; //     seconds to reach their flying area
const SPEED = 1; //          wandering speed (0.5 = calmer)

/* x, y, w, h, hinge = where each butterfly sits in the painting (%).
   to / m = where it flies on desktop / phone (share of the page). flap = wing beats per second. */
const FLIES = [
  { x: 2.94, y: 0.05, w: 6.83, h: 12.21, hinge: 44, to: [0.1, 0.17], m: [0.12, 0.14], flap: 3.4 },
  { x: 37.24, y: 0.05, w: 7.38, h: 13.97, hinge: 46, to: [0.64, 0.12], m: [0.82, 0.12], flap: 3.1 },
  { x: 60.91, y: 1.06, w: 22.33, h: 25.33, hinge: 44, to: [0.85, 0.22], m: [0.72, 0.21], flap: 2.0 },
  { x: 22.1, y: 2.55, w: 9.22, h: 14.82, hinge: 50, to: [0.18, 0.88], m: [0.14, 0.9], flap: 3.0 },
  { x: 3.96, y: 12.37, w: 21.82, h: 24.06, hinge: 49, to: [0.13, 0.4], m: [0.3, 0.19], flap: 2.3 },
  { x: 63.03, y: 26.55, w: 21.98, h: 33.14, hinge: 45, to: [0.86, 0.6], m: [0.76, 0.84], flap: 1.8 },
  { x: 10.01, y: 47.32, w: 22.57, h: 25.44, hinge: 31, to: [0.14, 0.68], m: [0.3, 0.84], flap: 2.1 },
];

export default function ContactPage() {
  const page = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const flies = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const root = page.current;
    const box = art.current;
    if (!root || !box) return;

    let raf = 0;
    let timer = 0;
    let visible = false;
    let flying = false;
    let t = 0;
    let last = 0;
    const phase = FLIES.map(() => 0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (dt: number) => {
      const R = root.getBoundingClientRect();
      const A = box.getBoundingClientRect();
      const phone = R.width <= 820;

      FLIES.forEach((f, i) => {
        const el = flies.current[i];
        if (!el) return;
        const w = (f.w / 100) * A.width;
        const h = (f.h / 100) * A.height;
        const hx = A.left - R.left + (f.x / 100) * A.width;
        const hy = A.top - R.top + (f.y / 100) * A.height;

        const k = Math.min(Math.max((t - i * 0.35) / TAKE_OFF, 0), 1); // they leave one after another
        const e = k * k * (3 - 2 * k);
        const s = t * SPEED;
        const p = i * 1.9;
        const [ax, ay] = phone ? f.m : f.to;
        const rx = R.width * (phone ? 0.07 : 0.045);
        const ry = R.height * (phone ? 0.025 : 0.06);
        /* two uneven waves each way, so no path repeats in an obvious loop */
        const tx = ax * R.width - w / 2 + rx * (Math.sin(s * (0.31 + i * 0.023) + p) + 0.4 * Math.sin(s * 0.83 + p * 2));
        const ty = ay * R.height - h / 2 + ry * (Math.sin(s * (0.47 + i * 0.017) + p * 3) + 0.35 * Math.sin(s * 1.21 + p));

        phase[i] += dt * f.flap * Math.PI * 2;
        const bob = Math.sin(phase[i]) * h * 0.025 * e;
        const x = hx + (tx - hx) * e;
        const y = hy + (ty - hy) * e - Math.sin(Math.PI * e) * 40 + bob;

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 - 0.15 * e})`;

        /* only the wings fold; the body never turns */
        const glide = 0.7 + 0.3 * Math.sin(s * 0.6 + p);
        const fold = 1 - Math.min(k * 4, 1) * 0.62 * glide * (0.5 - 0.5 * Math.cos(phase[i]));
        el.querySelectorAll<HTMLElement>(".ct-wing").forEach((wing) => (wing.style.transform = `scaleX(${fold})`));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      draw(dt);
      raf = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(raf);
      if (!visible || !flying) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    draw(0);
    const ro = new ResizeObserver(() => draw(0));
    ro.observe(root);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        window.clearTimeout(timer);
        if (visible && !flying && !reduce) {
          timer = window.setTimeout(() => {
            flying = true;
            root.classList.add("is-flying");
            run();
          }, START_DELAY);
        } else run();
      },
      { threshold: [0, 0.5] }
    );
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <main ref={page} className={`ct ${font.className}`}>
      <div className="ct-stage">
        <h1>Contact</h1>
        <div className="ct-lead">
          <p className="ct-left">
            <span>For projects, collaborations </span>
            <span>or just a chat.</span>
          </p>
          <p className="ct-right">
            <span>If you liked what you saw, </span>
            <span>come say hello.</span>
          </p>
        </div>
        <div ref={art} className="ct-art" role="img" aria-label="Nimi’s childhood crayon painting of butterflies, flowers and caterpillars, 2010">
          <img src="/contact/painting-clean.jpg" alt="" />
          <img src="/contact/painting.jpg" alt="" className="ct-original" />
        </div>
        <nav aria-label="Contact links">
          <a href={`mailto:${EMAIL}`}>Email</a>
          <a href={`tel:${PHONE}`}>Phone</a>
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Instagram</a>
        </nav>
      </div>

      {FLIES.map((f, i) => (
        <div key={i} ref={(el) => { flies.current[i] = el; }} className="ct-fly" aria-hidden="true">
          {(["left", "right"] as const).map((side) => (
            <img
              key={side}
              className="ct-wing"
              src={`/contact/b${i + 1}-wings.webp`}
              alt=""
              style={{
                transformOrigin: `${f.hinge}% 50%`,
                clipPath: side === "left" ? `inset(0 ${100 - f.hinge}% 0 0)` : `inset(0 0 0 ${f.hinge}%)`,
              }}
            />
          ))}
          <img src={`/contact/b${i + 1}-body.webp`} alt="" />
        </div>
      ))}

    <BackArrow href="/#explore" />
      <style>{CSS}</style>
    </main>
  );
}

const CSS = `
.ct { position: relative; overflow: hidden; height: 100svh; min-height: 560px; background: #fff; display: grid; place-items: center; }
.ct-stage { --u: min(100vw / 1440, 100svh / 900); position: relative; width: calc(1440 * var(--u)); height: calc(900 * var(--u)); }
.ct h1, .ct p { margin: 0; }

/* heading: Canva size 36 = 48px, 20% opacity, 67px line spacing */
.ct h1 { position: absolute; left: calc(409 * var(--u)); top: calc(142 * var(--u)); font-size: calc(48 * var(--u)); line-height: calc(67 * var(--u)); font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: rgba(0,0,0,.2); }

/* two lines of copy above the painting: size 12 = 16px, regular weight, 22px line spacing */
.ct-lead { position: absolute; left: calc(409 * var(--u)); top: calc(221 * var(--u)); width: calc(622 * var(--u)); display: flex; justify-content: space-between; z-index: 2;
  font-size: calc(16 * var(--u)); line-height: calc(22 * var(--u)); font-weight: 400; text-transform: uppercase; color: #000; }
.ct-lead span { display: block; white-space: nowrap; }
.ct-left { text-align: left; }
.ct-right { text-align: right; }

.ct-art { position: absolute; left: calc(409 * var(--u)); top: calc(272 * var(--u)); width: calc(622 * var(--u)); aspect-ratio: 2548 / 1883; }
.ct-art img, .ct-fly img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; user-select: none; }
.ct-original { transition: opacity .5s ease; }
.is-flying .ct-original { opacity: 0; }

/* links: size 12 = 16px, regular weight. Positions from her design, measured from the painting's left edge:
   Email 0 · Phone 162 · LinkedIn 406 · Instagram ends at the painting's right edge */
.ct nav { position: absolute; left: calc(409 * var(--u)); width: calc(622 * var(--u)); top: calc(736 * var(--u)); display: grid; grid-template-columns: calc(162 * var(--u)) calc(244 * var(--u)) 1fr auto; z-index: 2; }
.ct nav a { justify-self: start; white-space: nowrap; font-size: calc(16 * var(--u)); line-height: calc(22 * var(--u)); font-weight: 400; color: #000; text-transform: uppercase; text-decoration: none; }
.ct nav a:last-child { justify-self: end; }
.ct nav a:hover { opacity: .6; }
.ct nav a:focus-visible { outline: 2px solid #000; outline-offset: 4px; }

.ct-fly { position: absolute; left: 0; top: 0; z-index: 1; pointer-events: none; opacity: 0; will-change: transform; }
.is-flying .ct-fly { opacity: 1; }

/* phones: single column, readable sizes */
@media (max-width: 820px) {
  .ct-stage { width: 100%; height: auto; padding: 0 24px; box-sizing: border-box; }
  .ct h1, .ct-lead, .ct-art, .ct nav { position: relative; left: 0; top: 0; width: 100%; }
  .ct h1 { font-size: 36px; line-height: 48px; margin-bottom: 16px; }
   .ct-lead { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 24px; align-items: start; margin-bottom: 8px; font-size: clamp(12px, 3.6vw, 15px); line-height: 1.45; }
  .ct-lead span { display: inline; white-space: normal; }
  /* four links on one row, equal space between them */
  .ct nav { margin-top: -4px; display: flex; justify-content: space-between; }
  .ct nav a { font-size: clamp(13px, 4vw, 16px); line-height: 44px; }
}
`;