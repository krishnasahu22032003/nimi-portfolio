"use client";

/* components/ProjectMotion.tsx
 *
 * Project six — page 1 "MOTION IN CHAOS", followed by page 2 (ProjectImperfection) and page 3 (ProjectCrafts).
 * 1440 × 900 Canva artboard scaled by --cu, so every position below is a Canva pixel.
 * Fade-in comes from ProjectDetail (.pd-page / .pd-reveal / .is-in).
 */
import { useEffect, useRef } from "react";
import type { MotionClip, MotionData } from "../data/motionInChaos";
import ProjectImperfection from "./ProjectImperfection";
import ProjectCrafts from "./ProjectCrafts";

/* silent loop; plays only while visible; stays on the poster if the visitor prefers reduced motion */
function Clip({ clip, className }: { clip: MotionClip; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = true; // React does not always set the attribute, and autoplay needs it
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.15 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      src={clip.src}
      poster={clip.poster}
      aria-label={clip.label}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
    />
  );
}

export default function ProjectMotion({ data }: { data: MotionData }) {
  return (
    <>
      <section className="pd-page mc" aria-label={`${data.title} — ${data.kind}`}>
        <div className="mc-board">
          <h1 className="mc-h mc-title pd-reveal">{data.title}</h1>
          <p className="mc-h mc-kind pd-reveal">{data.kind}</p>

          <div className="mc-wide pd-reveal">
            <Clip clip={data.wide} className="mc-video" />
          </div>
          <div className="mc-tall pd-reveal">
            <Clip clip={data.tall} className="mc-video" />
          </div>

          <div className="mc-concept pd-reveal">
            <h2 className="mc-h">{data.conceptHeading}</h2>
            {data.paragraphs.map((lines, i) => (
              <p key={i}>
                {lines.map((line, j) => (
                  <span key={j} className="mc-line">{line} </span>
                ))}
              </p>
            ))}
          </div>

          <div className="mc-facts pd-reveal">
            <p>{data.size}</p>
            <p>
              {data.location.map((line, i) => (
                <span key={i} className="mc-line">{line} </span>
              ))}
            </p>
          </div>
        </div>
        <style>{CSS}</style>
      </section>
      <ProjectImperfection />
      <ProjectCrafts />
    </>
  );
}

const CSS = `
.mc {
  --cu: min(calc(100cqw / 1440), calc(100svh / 900));
  /* keeps the title clear of the 96px header on short screens */
  --top: max(0px, calc(80px - 90 * var(--cu)));
  /* ends just under the text (Canva y 812), so page 2 follows after a small gap */
    height: calc(872 * var(--cu) + var(--top));
  background: #fff; color: #000;
}
.mc-board {
  position: absolute; top: var(--top); left: calc((100% - 1440 * var(--cu)) / 2);
  width: calc(1440 * var(--cu)); height: calc(822 * var(--cu));
}
.mc h1, .mc h2, .mc p { margin: 0; }
.mc-board > * { position: absolute; }

.mc-h { font-size: calc(21.333 * var(--cu)); line-height: calc(28 * var(--cu)); font-weight: 500; white-space: nowrap; }
.mc-title { left: calc(90 * var(--cu)); top: calc(90 * var(--cu)); }
.mc-kind  { right: calc(170 * var(--cu)); top: calc(90 * var(--cu)); }

.mc-wide, .mc-tall { top: calc(151 * var(--cu)); height: calc(445.5 * var(--cu)); overflow: hidden; background: #efefef; }
.mc-wide { left: calc(90 * var(--cu)); width: calc(792 * var(--cu)); }
.mc-tall { left: calc(1019.5 * var(--cu)); width: calc(250.5 * var(--cu)); }
.mc-video { display: block; width: 100%; height: 100%; object-fit: cover; }

.mc-concept { left: calc(90 * var(--cu)); top: calc(632 * var(--cu)); }
.mc-concept p, .mc-facts p { font-size: calc(16 * var(--cu)); line-height: calc(22 * var(--cu)); font-weight: 400; }
.mc-concept h2 + p { margin-top: calc(16 * var(--cu)); }
.mc-concept p + p, .mc-facts p + p { margin-top: calc(22 * var(--cu)); }

.mc-facts { right: calc(170 * var(--cu)); top: calc(703 * var(--cu)); text-align: right; }
.mc-line { display: block; white-space: nowrap; }

/* tablets and phones: one column, readable type, lines reflow */
@media (max-width: 1023.98px) {
  .mc { height: auto; padding: 104px 16px 0; }
  .mc-board { position: static; width: auto; height: auto; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; }
  .mc-board > * { position: static; }
  .mc-h { font-size: 18px; line-height: 28px; white-space: normal; }
  .mc-kind { margin-top: 4px !important; }
  .mc-wide, .mc-tall { height: auto; margin-top: 24px; }
  .mc-wide { width: 100%; aspect-ratio: 16 / 9; }
  .mc-tall { width: min(100%, 320px); aspect-ratio: 9 / 16; align-self: center; margin-top: 16px; }
  .mc-concept { margin-top: 40px; }
  .mc-concept p, .mc-facts p { font-size: 14px; line-height: 22px; }
  .mc-concept h2 + p { margin-top: 16px; }
  .mc-concept p + p, .mc-facts p + p { margin-top: 16px; }
  .mc-facts { margin-top: 32px; text-align: left; }
  .mc-line { display: inline; white-space: normal; }
}
`;