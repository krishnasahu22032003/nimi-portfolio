import Link from "next/link";
import ArrowIcon, { ARROW_W, ARROW_H } from "./ArrowIcon";

/* ───── EDIT HERE ───── */
const ARROW_COLOR = "#000";

export default function BackArrow({ href = "/#explore", label = "Back to overview" }: { href?: string; label?: string }) {
  return (
    <>
      <Link href={href} aria-label={label} className="back-arrow">
        <ArrowIcon dir="left" />
      </Link>
      <style>{`
        .back-arrow { position: absolute; left: 8.5vw; bottom: 10svh; z-index: 5; display: block; width: ${ARROW_W}px; height: ${ARROW_H}px; color: ${ARROW_COLOR}; line-height: 0; transition: transform .25s ease; }
        .back-arrow:hover { transform: translateX(-6px); }
        .back-arrow:focus-visible { outline: 2px solid ${ARROW_COLOR}; outline-offset: 8px; }
        @media (max-width: 820px) {
          .back-arrow { left: 24px; bottom: 32px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .back-arrow { transition: none; }
          .back-arrow:hover { transform: none; }
        }
      `}</style>
    </>
  );
}