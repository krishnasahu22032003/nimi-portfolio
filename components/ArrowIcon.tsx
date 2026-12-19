/* One arrow for the whole site: About, Contact and every project.
   Change ARROW_W / ARROW_H / ARROW_STROKE here and every arrow updates together.
   Fixed px on purpose, so the thickness never changes with screen size. */
export const ARROW_W = 48;
export const ARROW_H = 40;
export const ARROW_STROKE = 6;

export default function ArrowIcon({ dir = "left" }: { dir?: "left" | "right" }) {
  const d =
    dir === "left"
      ? "M46 20H5M22 3L5 20L22 37" // ← shaft + open head
      : "M2 20H43M26 3L43 20L26 37"; // → shaft + open head
  return (
    <svg width={ARROW_W} height={ARROW_H} viewBox="0 0 48 40" fill="none" aria-hidden="true" focusable="false" style={{ display: "block" }}>
      <path d={d} stroke="currentColor" strokeWidth={ARROW_STROKE} strokeLinecap="butt" strokeLinejoin="miter" strokeMiterlimit={10} />
    </svg>
  );
}