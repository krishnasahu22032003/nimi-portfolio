"use client";

/* components/ProjectImperfection.tsx
 *
 * Project six, page 2 — "imPERFECTION".
 * Same 1440 × 900 Canva artboard system as ProjectMotion, so every position is a Canva pixel.
 */
import Image from "next/image";
import { useEffect, useRef } from "react";
import { IMPERFECTION as D } from "../data/Imperfection";

const lines = (list: string[]) =>
  list.map((line, i) => (
    <span key={i} className="im-line">{line} </span>
  ));

export default function ProjectImperfection() {
  const ref = useRef<HTMLElement>(null);

  /* fade in; a low threshold so the tall phone layout also triggers */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="pd-page im" aria-label="imPERFECTION">
      <div className="im-panel" aria-hidden="true" />
      <div className="im-board">
        <h2 className="im-title pd-reveal">
          {D.titleBlack}
          <span className="im-red">{D.titleRed}</span>
        </h2>
        <p className="im-intro im-red pd-reveal">{lines(D.intro)}</p>

        <div className="im-box pd-reveal">
          <Image {...D.box} alt={D.box.alt} sizes="(max-width: 1023px) 90vw, 27vw" quality={90} />
        </div>

        <div className="im-challenge pd-reveal">
          <h3>{D.challengeHeading}</h3>
          <p className="im-medium">{lines(D.challenge)}</p>
        </div>

        <div className="im-concept pd-reveal">
          <h3>{D.conceptHeading}</h3>
          <p>{lines(D.concept)}</p>
        </div>

        <div className="im-symbolism pd-reveal">
          <h3>{D.symbolismHeading}</h3>
          {D.symbolism.map((item) => (
            <p key={item.label}>
              {item.text.map((line, i) => (
                <span key={i} className="im-line">
                  {i === 0 ? <strong>{item.label}</strong> : null}
                  {line}{" "}
                </span>
              ))}
            </p>
          ))}
        </div>

        <div className="im-cartons pd-reveal">
          <Image {...D.cartons} alt={D.cartons.alt} sizes="(max-width: 1023px) 100vw, 36vw" quality={90} />
        </div>

        <div className="im-amul pd-reveal">
          <span className="im-circle" aria-hidden="true" />
          <Image {...D.amul} alt={D.amul.alt} sizes="(max-width: 1023px) 70vw, 19vw" quality={90} />
        </div>
        <p className="im-caption pd-reveal">{lines(D.caption)}</p>
      </div>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.im {
  --cu: min(calc(100cqw / 1440), calc(100svh / 900));
  /* ends just under the box (Canva y 826), so page 3 follows after a small gap */
  height: calc(856 * var(--cu));
  background: #fff; color: #000; overflow: hidden;
}
/* beige strip: bleeds to the left edge of the screen, ends at Canva x = 316 */
.im-panel {
  position: absolute; top: 0; bottom: 0; left: 0; background: #f3ede1;
  width: calc((100% - 1440 * var(--cu)) / 2 + 316 * var(--cu));
}
.im-board {
  position: absolute; top: 0; left: calc((100% - 1440 * var(--cu)) / 2);
  width: calc(1440 * var(--cu)); height: calc(856 * var(--cu));
}
.im h2, .im h3, .im p { margin: 0; }
.im-board > * { position: absolute; }
.im img { display: block; width: 100%; height: auto; }
.im-red { color: #bc4543; }
.im-line { display: block; white-space: nowrap; }

.im h2, .im h3, .im-intro { font-size: calc(21.333 * var(--cu)); font-weight: 500; line-height: calc(28 * var(--cu)); white-space: nowrap; }
.im-title { left: calc(91 * var(--cu)); top: calc(90 * var(--cu)); }
.im .im-intro { left: calc(91 * var(--cu)); top: calc(146.5 * var(--cu)); line-height: calc(29 * var(--cu)); }

.im-challenge, .im-concept, .im-symbolism { left: calc(518 * var(--cu)); }
.im-challenge { top: calc(268 * var(--cu)); }
.im-concept   { top: calc(389 * var(--cu)); }
.im-symbolism { top: calc(534 * var(--cu)); }
.im-challenge p, .im-concept p, .im-symbolism p { font-size: calc(16 * var(--cu)); line-height: calc(22 * var(--cu)); font-weight: 400; }
.im-challenge .im-medium, .im strong { font-weight: 500; }
.im-challenge h3 + p { margin-top: calc(19 * var(--cu)); }
.im-concept h3 + p, .im-symbolism h3 + p { margin-top: calc(19 * var(--cu)); }
.im-symbolism p + p { margin-top: calc(22 * var(--cu)); }

.im-box     { left: calc(84 * var(--cu));   top: calc(268 * var(--cu)); width: calc(371 * var(--cu)); }
.im-cartons { left: calc(831 * var(--cu));  top: calc(148 * var(--cu)); width: calc(514 * var(--cu)); }
.im-amul    { left: calc(1046 * var(--cu)); top: calc(432 * var(--cu)); width: calc(265 * var(--cu)); }
.im-amul img { position: relative; }
.im-circle {
  position: absolute; border-radius: 50%; background: #e0d5c0; aspect-ratio: 1;
  left: 12.5%; width: 98.5%; top: calc(80 / 318 * 100%);
}
.im-caption { left: calc(1045 * var(--cu)); top: calc(787 * var(--cu)); font-size: calc(13.333 * var(--cu)); line-height: calc(18 * var(--cu)); }

/* tablets and phones: one column, readable type, lines reflow */
@media (max-width: 1023.98px) {
  .im { height: auto; padding: 56px 16px 0; }
  .im-panel { display: none; }
  .im-board { position: static; width: auto; height: auto; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; }
  .im-board > * { position: static; }
  .im h2, .im h3, .im-intro { font-size: 18px; line-height: 28px; white-space: normal; }
  .im .im-intro { margin-top: 12px; line-height: 28px; }
  .im-box { width: min(100%, 420px); align-self: center; margin-top: 24px; }
  .im-challenge, .im-concept, .im-symbolism { margin-top: 40px; }
  .im-challenge p, .im-concept p, .im-symbolism p { font-size: 14px; line-height: 22px; }
  .im-challenge h3 + p, .im-concept h3 + p, .im-symbolism h3 + p { margin-top: 16px; }
  .im-symbolism p + p { margin-top: 16px; }
  .im-cartons { width: 100%; margin-top: 40px; }
  .im .im-amul { position: relative; width: min(75%, 320px); align-self: center; margin-top: 40px; }
  .im-caption { margin-top: 48px; font-size: 12px; line-height: 18px; text-align: center; }
  .im-line { display: inline; white-space: normal; }
}
`;