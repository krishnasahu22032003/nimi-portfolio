"use client";
/* components/ProjectInterpret.tsx
 *
 * Project eight · INTERPRET. Built from her 1440 × 900 Canva page 108 (card order from page 109).
 *
 *   · heading ........ x 90,  y 89,  18 Medium, #D98A1B, uppercase
 *   · subheading ..... x 90,  y 142, 18 / 30 Medium #000
 *   · text ........... x 90,  y 182, 16 / 26 Regular #000 (her line breaks kept on desktop)
 *   · 3 decks ........ front cards 210 × 294 (CARD_SCALE 0.8 of her 262 × 367), anchored by their bottom-right
 *                      corners at (500, 735) · (932, 755) · (1375, 755)
 *   · footer ......... x 90,  y 807, 16 / 26 Regular #000
 *
 * DECKS
 *   · cards[0] is the front card, cards[1] sits behind it, cards[2] behind that (the top three show more of
 *     their edge); the rest of the deck fans up-left a few px at a time, like a real deck.
 *   · click ANY card → it slides out to the front and is shown fully. Click it again, press Esc, or click
 *     anywhere outside the decks → it goes back into the deck.
 *   · decks with fewer than STACK_MIN images get plain card edges behind them (not clickable).
 *
 * The root <section> carries data-hiw-step="interpret" for the fixed BUILD / COMPOSE / INTERPRET / PERFORM timeline.
 * CSS prefix is "pi-". Do NOT put opacity / transform / filter on .pi-page or .pi-stage.
 */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { InterpretData } from "../data/puppetInterpret";
import HowItWorksNav from "./HowItWorksNav";

/* ------------------------------ TUNING ------------------------------ */
const COLOR_INK = "#000";
const COLOR_ACCENT = "#D98A1B"; // same orange as the PERFORM heading: paste her exact hex if it differs

/* CLIENT CHANGE: all cards smaller. CARD_SCALE = share of her Canva card size (262 × 367, ratio 0.714).
   1 = as on Canva · 0.8 = 20% smaller (now) · 0.7 = 30% smaller. The fan of back cards scales with it. */
const CARD_SCALE = 0.8;
const CARD_W = Math.round(262 * CARD_SCALE); // 210
const CARD_H = Math.round(367 * CARD_SCALE); // 294
const STACK_MIN = 7; // a deck is always at least this thick (plain edges fill the gap)

/* her Canva coordinates (px on the 1440 × 900 page) */
const GEO = {
  title: { x: 90, y: 89 },
  sub: { x: 90, y: 142 },
  text: { x: 90, y: 182 },
  footer: { x: 90, y: 807 },
  /* BOTTOM-RIGHT corner of each deck's FRONT card, left → right (the same corners as on her Canva page, so a
     smaller card shrinks toward them and the decks keep their right edges and the gap above the footer).
     fan = how far the back cards spread (1 = the left deck as measured on Canva) */
  decks: [
    { right: 500, bottom: 735, fanX: 1, fanY: 1, border: "#D6BC92" },
    { right: 932, bottom: 755, fanX: 1.08, fanY: 2, border: "#B8453F" },
    { right: 1375, bottom: 755, fanX: 1, fanY: 1.6, border: "#4C9BA6" },
  ],
};

type Open = (number | null)[]; // which card of each deck is pulled out (null = none)

const cssVars = (v: Record<string, string | number>): CSSProperties => v as unknown as CSSProperties;
const at = (x: number, y: number, extra: Record<string, string | number> = {}) =>
  cssVars({ "--x": x, "--y": y, ...extra });
const r1 = (n: number) => Math.round(n * 10) / 10;

/* where card i sits relative to the front card (design px): the top three show more of their edge,
   the rest creep up-left a few px at a time */
function fan(i: number, fx: number, fy: number) {
  if (i === 0) return { dx: 0, dy: 0 };
  const dx = i === 1 ? -47 : i === 2 ? -96 : -96 - 7.5 * (i - 2);
  const dy = i === 1 ? 0 : -8 * (i - 1);
  return { dx: r1(dx * fx * CARD_SCALE), dy: r1(dy * fy * CARD_SCALE) };
}

export default function ProjectInterpret({ data }: { data: InterpretData }) {
  const rootRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Open>(() => data.decks.map(() => null));

  /* reveal once, when the page first appears */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        const e = entries[0];
        if (e && e.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Esc or a click outside the decks puts the pulled-out cards back */
  useEffect(() => {
    const reset = () => setOpen((o: Open) => (o.some((v) => v !== null) ? o.map(() => null) : o));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") reset();
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest(".pi-deck")) reset();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  /* the front card is already fully visible → clicking it just puts the pulled-out card back */
  const pick = (d: number, i: number) =>
    setOpen((o: Open) => o.map((v, k) => (k === d ? (i === 0 || v === i ? null : i) : v)));

  return (
    <section
      ref={rootRef}
      className="pd-page pi-page"
      data-hiw-step="interpret"
      aria-label="Puppet theatre — interpret"
      style={cssVars({
        "--pi-ink": COLOR_INK,
        "--pi-accent": COLOR_ACCENT,
        "--cw": CARD_W,
        "--ch": CARD_H,
        "--fan-l": r1(140 * CARD_SCALE), // phones: room on the left / top for the fan of back cards
        "--fan-t": r1(56 * CARD_SCALE),
        "--nudge-x": r1(8 * CARD_SCALE),
        "--nudge-y": r1(5 * CARD_SCALE),
      })}
    >
      <div className="pi-stage">
        <HowItWorksNav active="interpret" stack="tablet" />
        <h2 className="pi-title pi-abs pi-r" style={at(GEO.title.x, GEO.title.y, { "--d": 0 })}>
          {data.heading}
        </h2>

        <p className="pi-sub pi-abs pi-r" style={at(GEO.sub.x, GEO.sub.y, { "--d": 1 })}>
          {data.subheading}
        </p>

        <div className="pi-body pi-abs pi-r" style={at(GEO.text.x, GEO.text.y, { "--d": 2 })}>
          {data.paragraphs.map((lines: string[], p: number) => (
            <p key={p} className="pi-text">
              {lines.map((t: string, i: number) => (
                <span key={i} className="pi-line">
                  {t}
                  {i < lines.length - 1 ? " " : null}
                </span>
              ))}
            </p>
          ))}
        </div>

        {/* ---------------- the three decks ---------------- */}
        {data.decks.map((deck, d: number) => {
          const g = GEO.decks[d] ?? GEO.decks[0];
          const total = Math.max(deck.cards.length, STACK_MIN);
          return (
            <div
              key={deck.id}
              className="pi-deck pi-abs pi-r"
              role="group"
              aria-label={`${deck.name} prompt cards, ${deck.cards.length} shown`}
              style={at(g.right - CARD_W, g.bottom - CARD_H, { "--d": 3 + d, "--edge": g.border })}
            >
              {Array.from({ length: total }, (_, i: number) => {
                const { dx, dy } = fan(i, g.fanX, g.fanY);
                const style = cssVars({ "--dx": dx, "--dy": dy, "--z": total - i });
                const card = deck.cards[i];

                if (!card) {
                  /* plain edge: only makes the deck look thick */
                  return <div key={`edge-${i}`} className="pi-edge" aria-hidden="true" style={style} />;
                }
                const isOpen = open[d] === i;
                return (
                  <button
                    key={card.src}
                    type="button"
                    className={`pi-card${isOpen ? " is-open" : ""}`}
                    style={style}
                    aria-pressed={isOpen}
                    aria-label={`${card.alt} (card ${i + 1} of ${deck.cards.length})`}
                    onClick={() => pick(d, i)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="pi-img" src={card.src} alt="" draggable={false} decoding="async" />
                  </button>
                );
              })}
            </div>
          );
        })}

        <p className="pi-text pi-foot pi-abs pi-r" style={at(GEO.footer.x, GEO.footer.y, { "--d": 6 })}>
          {data.footer.map((t: string, i: number) => (
            <span key={i} className="pi-line">
              {t}
              {i < data.footer.length - 1 ? " " : null}
            </span>
          ))}
        </p>
      </div>

      <noscript>
        <style>{`.pi-r{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
/* ===================== shared (and STACKED, <1100px wide or <640px tall) ===================== */
.pi-page { --u: 1px; --ease: cubic-bezier(.22, 1, .36, 1); background: #fff; }
.pi-title { margin: 0; font-size: 18px; line-height: 30px; font-weight: 500; letter-spacing: 0; color: var(--pi-accent); text-transform: uppercase; }
.pi-sub   { margin: 0; font-size: 18px; line-height: 30px; font-weight: 500; letter-spacing: 0; color: var(--pi-ink); }
.pi-text  { margin: 0; font-size: 16px; line-height: 26px; font-weight: 400; letter-spacing: 0; color: var(--pi-ink); text-align: left; }
.pi-body  { display: flex; flex-direction: column; gap: 16px; }

/* a deck = a box the size of its FRONT card; every card is positioned from it */
.pi-deck { position: relative; width: calc(var(--u) * var(--cw)); height: calc(var(--u) * var(--ch)); }

.pi-card, .pi-edge {
  position: absolute; inset: 0; box-sizing: border-box; margin: 0; padding: 0;
  z-index: var(--z);
  transform: translate(calc(var(--u) * var(--dx)), calc(var(--u) * var(--dy)));
}
.pi-card {
  border: 0; background: none; cursor: pointer; display: block;
  -webkit-tap-highlight-color: transparent;
  transition: transform .6s var(--ease), filter .4s ease;
}
.pi-img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: contain; pointer-events: none; user-select: none; -webkit-user-drag: none; }
.pi-edge { background: #fff; border: 2px solid var(--edge); pointer-events: none; }

/* a nudge on hover, so every card in the deck feels clickable */
@media (hover: hover) and (pointer: fine) {
  .pi-card:not(.is-open):hover {
    transform: translate(calc(var(--u) * (var(--dx) - var(--nudge-x))), calc(var(--u) * (var(--dy) - var(--nudge-y))));
  }
}
/* the chosen card slides to the front, fully visible */
.pi-card.is-open {
  z-index: 50;
  transform: translate(0, 0) scale(1.03);
  filter: drop-shadow(0 calc(var(--u) * 10) calc(var(--u) * 22) rgba(0, 0, 0, .2));
}
.pi-card:focus { outline: none; }
.pi-card:focus-visible { outline: 2px solid #000; outline-offset: 3px; }

/* reveal (same easing as every other page) */
.pi-r {
  opacity: 0; transform: translate3d(0, 14px, 0);
  transition: opacity .9s var(--ease), transform 1.1s var(--ease);
  transition-delay: calc(var(--d, 0) * 110ms + 100ms);
}
.is-in .pi-r { opacity: 1; transform: none; }

/* ===================== STACKED (<1100px wide or <640px tall) ===================== */
@media (max-width: 1099.98px), (max-height: 639.98px) {
  .pi-page { --u: 0.9px; scroll-snap-align: none; scroll-snap-stop: normal; padding-top: var(--header-h); }
  .pi-stage { display: flex; flex-direction: column; gap: 16px; padding: 40px 24px 72px; max-width: 34rem; margin: 0 auto; box-sizing: content-box; }
  .pi-title { margin-bottom: -4px; }
  .pi-text { text-wrap: pretty; }
  .pi-line { display: inline; }
  /* room on the left / top for the fan of back cards */
  .pi-deck { margin: calc(var(--u) * var(--fan-t)) 0 calc(var(--u) * 16) calc(var(--u) * var(--fan-l)); }
  .pi-foot { margin-top: 8px; }
}

/* ===================== DESKTOP: her 1440 × 900 composition, scaled to fit one screen ===================== */
@media (min-width: 1100px) and (min-height: 640px) {
  .pi-page {
    --u: min(1px, calc(100cqw / 1440), calc(var(--page-h) / 900));
    height: var(--page-h);
    display: grid; place-items: center;
    scroll-snap-align: start; scroll-snap-stop: always;
  }
  .pi-stage { position: relative; width: calc(var(--u) * 1440); height: calc(var(--u) * 900); }

  .pi-abs { position: absolute; left: calc(var(--u) * var(--x)); top: calc(var(--u) * var(--y)); margin: 0; }
  .pi-body { gap: calc(var(--u) * 26); }

  .pi-title { font-size: calc(var(--u) * 18); line-height: calc(var(--u) * 30); white-space: nowrap; }
  .pi-sub   { font-size: calc(var(--u) * 18); line-height: calc(var(--u) * 30); white-space: nowrap; }
  .pi-text  { font-size: calc(var(--u) * 16); line-height: calc(var(--u) * 26); }
  .pi-line  { display: block; white-space: nowrap; } /* her line breaks, kept exactly */
}

@media (prefers-reduced-motion: reduce) {
  .pi-r { transition: none !important; opacity: 1; transform: none; }
  .pi-card { transition: none !important; }
}
`;