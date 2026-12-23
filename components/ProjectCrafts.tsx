"use client";

/* components/ProjectCrafts.tsx
 *
 * Project six, page 3 — "METAL POT HOLDER STAND" and "KAKA".
 * Same 1440 × 900 Canva artboard system as the pages above, so every position is a Canva pixel.
 */
import Image from "next/image";
import { useEffect, useRef } from "react";
import { CRAFTS } from "../data/crafts";

export default function ProjectCrafts() {
  const ref = useRef<HTMLElement>(null);
  const { left, right } = CRAFTS;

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
    <section ref={ref} className="pd-page cr" aria-label={`${left.title} and ${right.title}`}>
      <div className="cr-board">
        <div className="cr-half">
          <h2 className="cr-title cr-title--left pd-reveal">{left.title}</h2>
          <div className="cr-art cr-art--left pd-reveal">
            <span className="cr-circle" aria-hidden="true" />
            <Image {...left.image} alt={left.image.alt} className="cr-pot" sizes="(max-width: 1023px) 80vw, 29vw" quality={90} />
          </div>
          <p className="cr-note cr-note--left pd-reveal">
            {left.notes.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        </div>

        <div className="cr-half">
          <h2 className="cr-title cr-title--right pd-reveal">{right.title}</h2>
          <div className="cr-art cr-art--right pd-reveal">
            <span className="cr-circle" aria-hidden="true" />
            <Image {...right.back} alt={right.back.alt} className="cr-back" sizes="(max-width: 1023px) 40vw, 17vw" quality={90} />
            <Image {...right.front} alt={right.front.alt} className="cr-front" sizes="(max-width: 1023px) 50vw, 20vw" quality={90} />
          </div>
          <p className="cr-note cr-note--right pd-reveal">
            {right.notes.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        </div>
      </div>
      <style>{CSS}</style>
    </section>
  );
}

/* .cr-art is the 642px circle box; the images inside are placed as shares of it */
const CSS = `
.cr {
  --cu: min(calc(100cqw / 1440), calc(100svh / 900));
  /* the page ends on this screen; always leaves room under the content for the arrows */
  height: max(calc(900 * var(--cu)), calc(771 * var(--cu) + 130px));
  background: #fff; color: #000; overflow: hidden;
}
.cr-board {
  position: absolute; top: 0; left: calc((100% - 1440 * var(--cu)) / 2);
  width: calc(1440 * var(--cu)); height: calc(900 * var(--cu));
}
.cr h2, .cr p { margin: 0; }
.cr-half { display: contents; }

.cr-title { position: absolute; top: calc(90 * var(--cu)); font-size: calc(21.333 * var(--cu)); line-height: calc(28 * var(--cu)); font-weight: 500; white-space: nowrap; }
.cr-title--left  { left: calc(90 * var(--cu)); }
.cr-title--right { right: calc(123 * var(--cu)); }

.cr-art { position: absolute; top: calc(129 * var(--cu)); width: calc(642 * var(--cu)); aspect-ratio: 1; }
.cr-art--left  { left: calc(123 * var(--cu)); }
.cr-art--right { left: calc(675 * var(--cu)); }
.cr-circle { position: absolute; inset: 0; border-radius: 50%; background: #f3ede1; }
/* the two circles overlap, so only the circle fades with its own side and neither covers the other art */
.cr-art img { position: absolute; height: auto; z-index: 1; }
.cr-pot   { left: calc(96 / 642 * 100%);  top: calc(79 / 642 * 100%);  width: calc(409 / 642 * 100%); }
.cr-back  { left: calc(111 / 642 * 100%); top: calc(109 / 642 * 100%); width: calc(232 / 642 * 100%); opacity: .76; }
.cr-front { left: calc(283 / 642 * 100%); top: calc(144 / 642 * 100%); width: calc(288 / 642 * 100%); }

.cr-note { position: absolute; top: calc(737 * var(--cu)); font-size: calc(13.333 * var(--cu)); line-height: calc(18 * var(--cu)); }
.cr-note span { display: block; white-space: nowrap; }
.cr-note--left  { left: calc(123 * var(--cu)); }
.cr-note--right { right: calc(125 * var(--cu)); top: calc(755 * var(--cu)); text-align: right; }

/* tablets and phones: the two works stack */
@media (max-width: 1023.98px) {
  .cr { height: auto; padding: 56px 16px 120px; }
  .cr-board { position: static; width: auto; height: auto; max-width: 520px; margin: 0 auto; }
  .cr-half { display: flex; flex-direction: column; }
  .cr-half + .cr-half { margin-top: 56px; }
  .cr-title, .cr-art, .cr-note { position: static; }
  .cr-title { font-size: 18px; line-height: 28px; }
  .cr-art { position: relative; left: 0; top: 0; width: 100%; margin-top: 16px; }
  .cr-note { margin-top: 12px !important; font-size: 12px; line-height: 18px; text-align: left; }
}
`;