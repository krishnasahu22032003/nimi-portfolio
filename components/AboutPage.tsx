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
            <Image src="/about/profile.jpg" alt="Portrait of Nimi" fill priority sizes="(max-width: 820px) 100vw, 27vw" />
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

/* phones: single column */
@media (max-width: 820px) {
  .ab-hero { height: auto; min-height: 0; display: block; overflow: visible; }
  .ab-page { width: auto; height: auto; padding: 112px 24px 104px; display: grid; grid-template-columns: 1fr auto; row-gap: 24px; }
  .ab-page > * { position: static; grid-column: 1 / -1; }
  .ab-big { font-size: 36px; line-height: 48px; }
  .ab-page > .ab-photo { position: relative; width: 100%; height: auto; aspect-ratio: 376 / 508; }
  .ab-copy { font-size: 16px; line-height: 25px; }
  .ab-copy p + p { margin-top: 20px; }
  .ab-copy span { display: inline; white-space: normal; }
  .ab-page > .ab-resume { grid-column: 1; align-self: end; font-size: 16px; line-height: 44px; }
}
`;