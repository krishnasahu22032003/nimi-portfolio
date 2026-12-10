"use client";
/* About page · Canva pages 130–135. All numbers are Canva px on the 1440 × 900 page. */
import Image from "next/image";
import { Familjen_Grotesk } from "next/font/google";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

const font = Familjen_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

/* ───────── EDIT HERE ───────── */
const RESUME_URL = "https://drive.google.com/file/d/1hKRCkrOUDv4mR9JUTTJZ6xFIJ9-UQMAH/view?usp=drivesdk";
const TITLE_GAP = 32; //   heading → image: the same for every topic
const TOPIC_GAP = 200; //  end of one topic → next heading
const SLIDE_MS = 950; //   speed of the page slide

const INTRO = [
  ["I'm an industrial designer who enjoys making things, but is just as curious", "about the thinking behind them. A graduate from Srishti Manipal Institute of", "Art, Design and Technology with an undergraduate degree in Industrial Arts", "and Design Practices. My work focuses on furniture and object design,", "moving between research, concept development, material exploration and", "making."],
  ["Beyond the product itself, I'm interested in how creative projects find their", "direction, how ideas develop and how different disciplines come together.", "Creative strategy, creative direction and design management are areas I'd", "like to explore further."],
  ["I'm drawn to projects that use culture and entertainment to influence", "behaviour and create shared experiences. I particularly enjoy immersive", "experiences and quirky, whimsical details that make people curious, invite", "participation and give them something to remember."],
];

/* image: [file, x, y, width, height, alt, crop position?] */
type Img = [string, number, number, number, number, string, string?];
type Topic = { title: string; right?: boolean; h: number; imgs: Img[]; text: { x: number; y: number; w: number; p: string[][] } };

const TOPICS: Topic[] = [
  {
    title: "Painting & Fine Arts", h: 576,
    imgs: [
      ["painting-1", 0, 0, 378, 285, "Crayon drawing of a girl skipping beside a seated woman"],
      ["painting-2", 391, 0, 366, 285, "Painting of two people in a kitchen"],
      ["painting-3", 770, 0, 235, 337, "Painting of a girl sitting under a giant jar of colours"],
      ["painting-4", 1019, 0, 245, 337, "Nimi as a child beside her framed painting"],
      ["painting-5", 0, 298, 378, 278, "Drawing of dancers on a patterned floor"],
      ["painting-6", 391, 298, 366, 278, "Painting of hands holding a tray of cupcakes"],
    ],
    text: { x: 771, y: 446, w: 493, p: [["Having explored fine arts since childhood, I've developed an", "eye for colour, patterns and composition."], ["I enjoy bringing these elements into the furniture and objects I", "design, even when working with technical or functional forms."]] },
  },
  {
    title: "Taekwondo", right: true, h: 584,
    imgs: [
      ["taekwondo-1", 1, 104, 479, 320, "Team with medals at the State Taekwondo Championship"],
      ["taekwondo-2", 488, 40, 272, 383, "Nimi receiving a certificate", "40% 50%"],
      ["taekwondo-3", 800, 0, 464, 288, "Nimi holding two medals"],
      ["taekwondo-4", 800, 296, 464, 288, "Nimi performing a high kick"],
    ],
    text: { x: 0, y: 448, w: 760, p: [["Taekwondo was a big part of my childhood. In the ring, things didn't always go as planned.", "I'd take a hit, lose my balance or get caught off guard, and have to figure out what went wrong", "before making my next move."], ["Over time, I found myself approaching situations outside the ring in much the same way."]] },
  },
  {
    title: "Travelling", h: 771,
    imgs: [
      ["travel-1", 0, 0, 384, 289, "A painting class in a studio"],
      ["travel-2", 400, 0, 413, 289, "Scuba diving among small fish"],
      ["travel-3", 822, 0, 442, 289, "Climbing a fossil-themed wall"],
      ["travel-4", 0, 304, 534, 305, "Painting outdoors beside a river"],
      ["travel-5", 550, 304, 263, 305, "Learning to surf", "50% 65%"],
      ["travel-6", 822, 304, 442, 305, "Playing table tennis with children on a stone table", "50% 80%"],
    ],
    text: { x: 0, y: 641, w: 780, p: [["I love the thrill of unfamiliar experiences, meeting people along the way and stepping outside my", "comfort zone."], ["Over the years, that's taken me from bungee jumping and skydiving to learning to surf and", "swimming alongside sharks. For me, the best souvenirs are the experiences I never planned for."]] },
  },
  {
    title: "Nature", right: true, h: 408,
    imgs: [
      ["nature-1", 336, 0, 295, 408, "A misty hill path with railings", "50% 80%"],
      ["nature-2", 644, 0, 300, 408, "Nimi as a child carrying camping bags"],
      ["nature-3", 960, 0, 304, 408, "Hikers resting under a cloudy sky"],
    ],
    text: { x: 0, y: 304, w: 320, p: [["I love being out in nature, especially on a", "good hike. I'm just not always prepared", "for the insects and reptiles I come", "across..."]] },
  },
  {
    title: "Psychology", h: 104, imgs: [],
    text: { x: 0, y: 0, w: 620, p: [["I'm fascinated by how the mind works, how different people perceive the same", "things and what shapes the way we think and behave. I love exploring what", "makes us connect with certain experiences, relate to objects and attach", "meaning to the things around us."]] },
  },
  {
    title: "Baking, Hosting & Gifting", right: true, h: 405,
    imgs: [
      ["baking-1", 296, 129, 352, 276, "Hand-painted Rakhi cards"],
      ["baking-2", 664, 0, 304, 405, "Handmade gift bags"],
      ["baking-3", 977, 0, 287, 405, "Nimi as a child holding a basket of treats"],
    ],
    text: { x: 0, y: 327, w: 290, p: [["I love putting thought into the little", "things that make people feel special", "and cared for."]] },
  },
];

const vars = (v: Record<string, string | number>) => v as unknown as CSSProperties;

function Copy({ p }: { p: string[][] }) {
  return (
    <>
      {p.map((lines, i) => (
        <p key={i}>
          {lines.map((l) => (
            <span key={l}>{l} </span>
          ))}
        </p>
      ))}
    </>
  );
}

export default function AboutPage() {
  const root = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const slide = useRef<(down: boolean) => void>(() => {});

  useEffect(() => {
    const el = root.current;
    const next = sheet.current;
    if (!el || !next) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.matchMedia("(min-width: 821px)");
    let raf = 0;
    let busy = false;
    let lastWheel = 0;
    const top = () => next.getBoundingClientRect().top + window.scrollY;
    const jump = (y: number) => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });

    /* the page slide: slow start, fast middle, soft landing */
    slide.current = (down) => {
      const from = window.scrollY;
      const to = down ? top() : 0;
      if (reduce) return jump(to);
      const t0 = performance.now();
      busy = true;
      const step = (now: number) => {
        const k = Math.min((now - t0) / SLIDE_MS, 1);
        const e = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2;
        jump(from + (to - from) * e);
        if (k < 1) raf = requestAnimationFrame(step);
        else busy = false;
      };
      raf = requestAnimationFrame(step);
    };

    /* one wheel / trackpad gesture on the first page = one whole page */
    const onWheel = (ev: WheelEvent) => {
      if (reduce || !desktop.matches || ev.ctrlKey) return;
      const now = performance.now();
      const sameGesture = now - lastWheel < 180; // trackpad momentum
      lastWheel = now;
      const y = window.scrollY;
      const down = ev.deltaY > 0;
      const crossing = down ? y < top() - 2 : y > 0 && y <= top() + 2;
      if (busy || crossing) {
        ev.preventDefault();
        if (!busy && !sameGesture) slide.current(down);
      }
    };

    /* first page sinks back while the next sheet covers it */
    const onScroll = () => el.style.setProperty("--p", String(Math.min(window.scrollY / window.innerHeight, 1)));
    onScroll();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <main ref={root} className={`ab ${font.className}`} style={vars({ "--gap": TITLE_GAP, "--topic": TOPIC_GAP })}>
      <section className="ab-hero" aria-label="About me">
        <div className="ab-page">
          <h1 className="ab-big ab-about">About<br />Me</h1>
          <div className="ab-photo">
            <Image src="/about/profile.jpg" alt="Portrait of Nimi" fill priority sizes="(max-width: 820px) 100vw, 32vw" />
          </div>
          <h2 className="ab-big ab-hello"><span>Hello,</span><br />I&apos;m Nimi.</h2>
          <div className="ab-copy ab-intro"><Copy p={INTRO} /></div>
          <a className="ab-resume" href={RESUME_URL} target="_blank" rel="noopener noreferrer">Resume</a>
          <button type="button" className="ab-arrow" aria-label="Go to hobbies and interests" onClick={() => slide.current(true)}>
            <svg viewBox="0 0 18 88" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 2V85M2 76l7 9 7-9" />
            </svg>
          </button>
        </div>
      </section>

      <div ref={sheet} className="ab-sheet">
        <header className="ab-lead">
          <p>A few hobbies &amp; interests</p>
          <h2>I’ve grown up with.</h2>
        </header>
        {TOPICS.map((t) => (
          <section key={t.title} className="ab-topic">
            <h3 className={t.right ? "is-right" : undefined}>{t.title}</h3>
            <div className="ab-board" style={vars({ "--h": t.h })}>
              {t.imgs.map(([f, x, y, w, h, alt, pos]) => (
                <div key={f} className="ab-img" style={vars({ "--x": x, "--y": y, "--w": w, "--h": h })}>
                  <Image src={`/about/${f}.jpg`} alt={alt} fill sizes="(max-width: 820px) 50vw, 40vw" style={{ objectFit: "cover", objectPosition: pos }} />
                </div>
              ))}
              <div className="ab-copy ab-text" style={vars({ "--x": t.text.x, "--y": t.text.y, "--w": t.text.w })}>
                <Copy p={t.text.p} />
              </div>
            </div>
          </section>
        ))}
      </div>
      <style>{CSS}</style>
    </main>
  );
}

const CSS = `
.ab { --u: calc(min(100vw, 1600px) / 1440); background: #fff; color: #000; -webkit-font-smoothing: antialiased; }
.ab h1, .ab h2, .ab h3, .ab p { margin: 0; }

/* first page (Canva 130) */
.ab-hero { position: sticky; top: 0; height: 100svh; min-height: 560px; overflow: hidden; display: grid; place-items: center; }
.ab-page { --u: min(100vw / 1440, 100svh / 900); position: relative; width: calc(1440 * var(--u)); height: calc(900 * var(--u));
  transform: translateY(calc(var(--p, 0) * -48px)) scale(calc(1 - var(--p, 0) * .06)); opacity: calc(1 - var(--p, 0) * .7); }
.ab-page > * { position: absolute; }
.ab-big { top: calc(140 * var(--u)); font-size: calc(56 * var(--u)); line-height: calc(78 * var(--u)); font-weight: 700; }
.ab-about { left: calc(89 * var(--u)); text-transform: uppercase; letter-spacing: .2em; font-weight: 600; color: rgba(0,0,0,.2); }
.ab-photo { left: calc(190 * var(--u)); top: calc(211 * var(--u)); width: calc(450 * var(--u)); height: calc(604 * var(--u)); }
.ab-photo img { object-fit: cover; object-position: 50% 100%; }
.ab-hello { left: calc(720 * var(--u)); }
.ab-hello span { color: rgba(0,0,0,.2); }
.ab-copy { font-size: calc(18.7 * var(--u)); line-height: calc(26 * var(--u)); color: #222; }
.ab-copy p + p { margin-top: calc(26 * var(--u)); }
.ab-copy span { display: block; white-space: nowrap; }
.ab-intro { left: calc(720 * var(--u)); top: calc(328 * var(--u)); }
.ab-resume { right: calc(95 * var(--u)); top: calc(787 * var(--u)); font-size: calc(18.7 * var(--u)); line-height: calc(26 * var(--u)); color: #4568dc; text-decoration: underline; text-underline-offset: 3px; }
.ab-arrow { left: calc(1364 * var(--u)); top: calc(724 * var(--u)); width: calc(18 * var(--u)); height: calc(88 * var(--u)); padding: 0; border: 0; background: none; color: #000; cursor: pointer; }
.ab-arrow svg { width: 100%; height: 100%; display: block; transition: transform .35s ease; }
.ab-arrow:hover svg { transform: translateY(6px); }
.ab-resume:focus-visible, .ab-arrow:focus-visible { outline: 2px solid #4568dc; outline-offset: 4px; }

/* hobbies sheet (Canva 131–135) */
.ab-sheet { position: relative; z-index: 1; background: #fff; box-shadow: 0 -24px 60px rgba(0,0,0,.1);
  padding: calc(110 * var(--u)) 0 calc(140 * var(--u)); }
.ab-lead, .ab-topic { width: calc(1264 * var(--u)); margin: 0 auto; }
.ab-lead p { font-size: calc(24 * var(--u)); line-height: 1.3; font-weight: 700; text-transform: uppercase; color: #999; }
.ab-lead h2 { font-size: calc(37 * var(--u)); line-height: 1.25; font-weight: 700; color: #111; }
.ab-lead + .ab-topic { margin-top: calc(72 * var(--u)); }
.ab-topic + .ab-topic { margin-top: calc(var(--topic) * var(--u)); }
.ab-topic h3 { font-size: calc(24 * var(--u)); line-height: 1.25; font-weight: 700; margin-bottom: calc(var(--gap) * var(--u)); }
.ab-topic h3.is-right { text-align: right; }
.ab-board { position: relative; height: calc(var(--h) * var(--u)); }
.ab-img, .ab-text { position: absolute; left: calc(var(--x) * var(--u)); top: calc(var(--y) * var(--u)); width: calc(var(--w) * var(--u)); }
.ab-img { height: calc(var(--h) * var(--u)); overflow: hidden; }

/* phones: one column of text, two columns of photos */
@media (max-width: 820px) {
  .ab { --u: 1px; }
  .ab-hero { position: static; height: auto; display: block; overflow: visible; }
  .ab-page { width: auto; height: auto; transform: none; opacity: 1; padding: 112px 24px 56px; display: grid; grid-template-columns: 1fr auto; row-gap: 24px; }
  .ab-page > * { position: static; grid-column: 1 / -1; }
  .ab-big { font-size: 40px; line-height: 52px; }
  .ab-page > .ab-photo { position: relative; width: 100%; height: auto; aspect-ratio: 450 / 604; }
  .ab-copy { font-size: 16px; line-height: 25px; }
  .ab-copy p + p { margin-top: 20px; }
  .ab-copy span { display: inline; white-space: normal; }
  .ab-page > .ab-resume { grid-column: 1; align-self: end; font-size: 16px; line-height: 44px; }
  .ab-page > .ab-arrow { grid-column: 2; width: 18px; height: 88px; }
  .ab-sheet { padding: 64px 24px 80px; }
  .ab-lead, .ab-topic { width: auto; }
  .ab-lead p { font-size: 15px; }
  .ab-lead h2 { font-size: 28px; }
  .ab-lead + .ab-topic { margin-top: 48px; }
  .ab-topic + .ab-topic { margin-top: 96px; }
  .ab-topic h3, .ab-topic h3.is-right { font-size: 20px; text-align: left; margin-bottom: 20px; }
  .ab-board { height: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ab-img { position: relative; left: 0; top: 0; width: auto; height: auto; aspect-ratio: 4 / 5; }
  .ab-text { position: static; width: auto; grid-column: 1 / -1; margin-top: 16px; }
}
`;