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

const MIN_LOCK_MS = 700; // one gesture = one page: always ignore further scrolling for this long
const QUIET_MS = 180; // a pause this long means the next event is a new gesture
const MAX_LOCK_MS = 1400; // after this, a strong, steady scroll (mouse wheel) is accepted without a pause
const STRONG_DELTA = 40; // px: momentum is usually weaker than this by MAX_LOCK_MS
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
    let locked = false;
    let lockedAt = -Infinity;
    let lockDir: 1 | -1 = 1;
    let lastWheel = -Infinity;
    let prev1 = 0; // size of the last wheel event
    let prev2 = 0; // size of the one before

    const go = (top: number, dir: 1 | -1) => {
      locked = true;
      lockedAt = performance.now();
      lockDir = dir;
      window.scrollTo({ top, behavior: reduce.matches ? "auto" : "smooth" });
    };
    /* a popup that freezes the page must not be scrolled behind */
    const frozen = () =>
      getComputedStyle(document.body).overflowY === "hidden" ||
      getComputedStyle(document.documentElement).overflowY === "hidden";

    const onWheel = (e: WheelEvent) => {
      if (!desktop.matches || e.ctrlKey || e.defaultPrevented) return; // pinch-zoom, or used by the page itself

      /* some browsers report lines or pages instead of pixels */
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      const size = Math.abs(e.deltaY * unit);
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;

      const now = performance.now();
      const paused = now - lastWheel >= QUIET_MS;
      /* momentum only fades, so two rises in a row mean a fresh swipe */
      const newSwipe = size > prev1 && prev1 > prev2 && size >= prev2 * 1.5 && size - prev2 >= 8;
      const reversed = dir !== lockDir && size >= 4;
      const steady = now - lockedAt >= MAX_LOCK_MS && size >= STRONG_DELTA && size >= prev1;

      lastWheel = now;
      prev2 = paused ? 0 : prev1;
      prev1 = size;

      if (locked) {
        const release = now - lockedAt >= MIN_LOCK_MS && (paused || newSwipe || reversed || steady);
        if (!release) {
          e.preventDefault();
          return;
        }
        locked = false;
      }

      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // sideways gesture
      if (frozen() || scrollsInside(e.target, dir)) return;
      const top = targetFor(dir);
      if (top === null) return;
      e.preventDefault(); // also for tiny first events, so the browser does not start its own scroll
      if (size >= 4) go(top, dir);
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
      if (!e.repeat) go(top, dir);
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