"use client";
/* components/ProjectScrollProgress.tsx   (or src/components/ProjectScrollProgress.tsx)
 *
 * The small "92 %" scroll counter in the bottom-left corner (same idea as cathydolle.com case studies).
 *
 *  · shows how far down the page the visitor is: 0 % at the top … 100 % at the very bottom
 *  · fixed to the screen, never blocks clicks (pointer-events: none)
 *  · mix-blend-mode: difference → black on light pages, white on dark photos / videos (same trick as the
 *    flower on the projects slider), so it is always readable
 *  · updates the number straight in the DOM (no React re-render on every scroll tick → no jank)
 *  · drawn into <body> with a portal: ProjectDetail's root uses `container-type`, which would otherwise
 *    trap position:fixed inside the page instead of the screen
 *
 * Used once, inside components/ProjectDetail.tsx, so it appears on EVERY project.
 */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Familjen_Grotesk } from "next/font/google";

const grotesk = Familjen_Grotesk({ subsets: ["latin"], weight: ["500"], display: "swap" });

/* ------------------------------ TUNING ------------------------------ */
const EDGE = 16; // px — distance from the left and bottom edges of the screen
const FONT_SIZE = 12; // px
const LINE_HEIGHT = 16; // px
const Z_INDEX = 40; // above the page, below modals / the site header menu

const STYLE: CSSProperties = {
  position: "fixed",
  left: `max(${EDGE}px, env(safe-area-inset-left, 0px))`,
  bottom: `max(${EDGE}px, env(safe-area-inset-bottom, 0px))`,
  zIndex: Z_INDEX,
  margin: 0,
  pointerEvents: "none",
  userSelect: "none",
  color: "#fff",
  mixBlendMode: "difference",
  fontSize: FONT_SIZE,
  lineHeight: `${LINE_HEIGHT}px`,
  fontWeight: 500,
  letterSpacing: "0.02em",
  textTransform: "uppercase",
  fontVariantNumeric: "tabular-nums", // digits all the same width → the "%" never wobbles
  whiteSpace: "nowrap",
};

export default function ProjectScrollProgress() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const numRef = useRef<HTMLSpanElement>(null);

  /* the portal target only exists in the browser */
  useEffect(() => {
    setHost(document.body);
  }, []);

  useEffect(() => {
    if (!host) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      if (numRef.current && numRef.current.textContent !== String(p)) numRef.current.textContent = String(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("load", onScroll);
    /* the page grows while images / videos load and when pinned sections mount → recalculate */
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("load", onScroll);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [host]);

  if (!host) return null;

  return createPortal(
    <p className={grotesk.className} style={STYLE} aria-hidden="true">
      <span ref={numRef}>0</span>&nbsp;%
    </p>,
    host
  );
}