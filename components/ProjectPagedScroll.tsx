"use client";
/* components/ProjectPagedScroll.tsx
 *
 * Project eight only: page-to-page scrolling from BUILD to PERFORM.
 * Everything before and after scrolls continuously as usual.
 * Desktop wheel / trackpad / keyboard. Phones and tablets (≤820px) keep normal scrolling.
 */
import { useEffect } from "react";

const FIRST = 'section[data-hiw-step="build"]';
const LAST = 'section[data-hiw-step="perform"]';

const MIN_LOCK_MS = 700; // one gesture = one page: ignore further scrolling for at least this long…
const QUIET_MS = 180; // …and until the trackpad's momentum has stopped
const ENTER_AT = 0.85; // snap into the zone once the first / last page shows by 15%

/* the scroll positions to stop at (worked out fresh each time, so resizing is handled) */
function getStops(): number[] {
  const first = document.querySelector<HTMLElement>(FIRST);
  const last = document.querySelector<HTMLElement>(LAST);
  if (!first || !last) return [];

  const vh = window.innerHeight;
  const stops: number[] = [];
  let el: Element | null = first;
  while (el) {
    const box = el.getBoundingClientRect();
    if (box.height >= vh * 0.5) {
      const top = Math.round(box.top + window.scrollY);
      stops.push(top);
      /* a section taller than the screen gets extra stops, so none of it is skipped */
      if (box.height > vh * 1.05) {
        const end = Math.round(top + box.height - vh);
        for (let y = top + vh; y < end - vh * 0.25; y += vh) stops.push(y);
        stops.push(end);
      }
    }
    if (el === last || el.contains(last)) break;
    el = el.nextElementSibling;
  }
  return stops;
}

/* where to go for one step up or down; null = let the browser scroll normally */
function targetFor(dir: 1 | -1): number | null {
  const stops = getStops();
  if (!stops.length) return null;
  const y = window.scrollY;
  const reach = window.innerHeight * ENTER_AT;
  const first = stops[0];
  const last = stops[stops.length - 1];

  if (dir === 1) {
    if (y >= last - 4) return null; // leaving downwards
    if (y < first - 4) return first - y < reach ? first : null;
    return stops.find((s) => s > y + 4) ?? null;
  }
  if (y <= first + 4) return null; // leaving upwards
  if (y > last + 4) return y - last < reach ? last : null;
  return [...stops].reverse().find((s) => s < y - 4) ?? null;
}

/* is the cursor over something that scrolls by itself (a popup, a list)? */
function scrollsInside(node: EventTarget | null, dir: 1 | -1) {
  let el = node instanceof Element ? node : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      const room = dir === 1 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop;
      if (room > 1) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export default function ProjectPagedScroll() {
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 821px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lockedAt = -Infinity;
    let lastWheel = -Infinity;
    let locked = false;

    const go = (top: number) => {
      locked = true;
      lockedAt = performance.now();
      window.scrollTo({ top, behavior: reduce.matches ? "auto" : "smooth" });
    };
    /* a popup that freezes the page must not be scrolled behind */
    const frozen = () =>
      getComputedStyle(document.body).overflowY === "hidden" ||
      getComputedStyle(document.documentElement).overflowY === "hidden";

    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      const quiet = now - lastWheel;
      lastWheel = now;
      if (!desktop.matches || e.ctrlKey || e.defaultPrevented) return; // pinch-zoom, or used by the page itself
      if (locked) {
        if (now - lockedAt < MIN_LOCK_MS || quiet < QUIET_MS) {
          e.preventDefault();
          return;
        }
        locked = false;
      }
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || Math.abs(e.deltaY) < 4) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (frozen() || scrollsInside(e.target, dir)) return;
      const top = targetFor(dir);
      if (top === null) return;
      e.preventDefault();
      go(top);
    };

    const onKey = (e: KeyboardEvent) => {
      if (!desktop.matches || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || frozen()) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === " " && t.closest("button, a, [role='button']")) return;
      let dir: 1 | -1;
      if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) dir = 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) dir = -1;
      else return;
      const top = targetFor(dir);
      if (top === null) return;
      e.preventDefault();
      if (!e.repeat) go(top);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}