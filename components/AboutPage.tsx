/* About page · Canva page 130. All numbers are Canva px on the 1440 × 900 page. */
import Image from "next/image";
import { Familjen_Grotesk } from "next/font/google";
import BackArrow from "./BackArrow";

const font = Familjen_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

/* ───────── EDIT HERE ───────── */
const RESUME_URL = "https://drive.google.com/file/d/1hKRCkrOUDv4mR9JUTTJZ6xFIJ9-UQMAH/view?usp=drivesdk";

const INTRO = [
  ["I'm an industrial designer who enjoys making things, but is just as", "curious about the thinking behind them. A graduate from Srishti", "Manipal Institute of Art, Design and Technology with an", "undergraduate degree in Industrial Arts and Design Practices. My", "work focuses on furniture and object design, moving between", "research, concept development, material exploration and making."],
  ["Beyond the product itself, I'm interested in how creative projects", "find their direction, how ideas develop and how different", "disciplines come together. Creative strategy, creative direction", "and design management are areas I'd like to explore further."],
  ["I'm drawn to projects that use culture and entertainment to", "influence behaviour and create shared experiences. I particularly", "enjoy immersive experiences and quirky, whimsical details that", "make people curious, invite participation and give them", "something to remember."],
];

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
  return (
    <main className={`ab ${font.className}`}>
      <section className="ab-hero" aria-label="About me">
        <div className="ab-page">
          <h1 className="ab-big ab-about">
            About
            <br />
            Me
          </h1>
          <div className="ab-photo">
            <Image src="/about/profile.jpg" alt="Portrait of Nimi" fill priority sizes="(max-width: 599px) 100vw, (max-width: 820px) 420px, 27vw" />
          </div>
          <h2 className="ab-big ab-hello">
            <span>Hello,</span>
            <br />
            I&apos;m Nimi.
          </h2>
          <div className="ab-copy ab-intro">
            <Copy p={INTRO} />
          </div>
          <a className="ab-resume" href={RESUME_URL} target="_blank" rel="noopener noreferrer">
            Resume
          </a>
        </div>
        <BackArrow href="/#explore" />
      </section>
      <style>{CSS}</style>
    </main>
  );
}

const CSS = `
.ab { background: #fff; color: #000; -webkit-font-smoothing: antialiased; }
.ab h1, .ab h2, .ab p { margin: 0; }

/* About page (Canva 130) */
.ab-hero { position: relative; height: 100svh; min-height: 560px; overflow: hidden; display: grid; place-items: center; }
.ab-page { --u: min(100vw / 1440, 100svh / 900); position: relative; width: calc(1440 * var(--u)); height: calc(900 * var(--u)); }
.ab-page > * { position: absolute; }

/* both headers: Canva size 36 = 48px, 67px line spacing, same top line */
.ab-big { top: calc(167 * var(--u)); font-size: calc(48 * var(--u)); line-height: calc(67 * var(--u)); font-weight: 700; }
.ab-about { left: calc(115 * var(--u)); text-transform: uppercase; letter-spacing: .2em; font-weight: 600; color: rgba(0,0,0,.2); }
.ab-hello { left: calc(685 * var(--u)); }
.ab-hello span { color: rgba(0,0,0,.2); }

.ab-photo { left: calc(221 * var(--u)); top: calc(248 * var(--u)); width: calc(376 * var(--u)); height: calc(508 * var(--u)); }
.ab-photo img { object-fit: cover; object-position: 50% 100%; }

.ab-copy { font-size: calc(18.7 * var(--u)); line-height: calc(26 * var(--u)); color: #222; }
.ab-copy p + p { margin-top: calc(26 * var(--u)); }
.ab-copy span { display: block; white-space: nowrap; }
.ab-intro { left: calc(685 * var(--u)); top: calc(316 * var(--u)); }

.ab-resume { right: calc(118 * var(--u)); top: calc(732 * var(--u)); font-size: calc(18.7 * var(--u)); line-height: calc(26 * var(--u)); color: #4568dc; text-decoration: underline; text-underline-offset: 3px; }
.ab-resume:focus-visible { outline: 2px solid #4568dc; outline-offset: 4px; }

/* phones, portrait tablets and landscape phones: single column */
@media (max-width: 820px), (max-width: 1100px) and (orientation: portrait), (max-width: 1000px) and (max-height: 500px) {
  .ab-hero { height: auto; min-height: 100svh; display: block; overflow: visible; }
  .ab-page { box-sizing: border-box; width: 100%; max-width: 568px; height: auto; margin: 0 auto;
    padding: 104px max(24px, env(safe-area-inset-right)) calc(104px + env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
    display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 32px; }
  .ab-page > * { position: static; }
  .ab-big { font-size: clamp(32px, 9vw, 40px); line-height: 1.3; }
   .ab-page > .ab-photo { position: relative; left: auto; top: auto; justify-self: center; width: min(100%, 420px, calc((100svh - 260px) * 376 / 508)); height: auto; aspect-ratio: 376 / 508; }
  .ab-copy { font-size: 16px; line-height: 26px; }
  .ab-copy p + p { margin-top: 16px; }
  .ab-copy span { display: inline; white-space: normal; }
  .ab-page > .ab-resume { justify-self: start; min-width: 44px; margin-top: -8px; font-size: 16px; line-height: 44px; }
}

/* landscape phones: photo beside the text */
@media (orientation: landscape) and (max-height: 500px) and (max-width: 1000px) {
  .ab-page { max-width: 1000px; padding-top: 80px; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); grid-template-rows: auto auto auto 1fr; column-gap: 32px; row-gap: 24px; }
  .ab-about { grid-column: 1 / -1; }
  .ab-page > .ab-photo { grid-column: 1; grid-row: 2 / 5; align-self: start; width: 100%; }
  .ab-hello, .ab-intro, .ab-page > .ab-resume { grid-column: 2; }
}
`;