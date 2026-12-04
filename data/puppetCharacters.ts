/* -------------------------------------------------------------------------
 * data/puppetCharacters.ts  (or src/data/puppetCharacters.ts)
 * Project eight (Puppet theatre) — COMPOSE · "3. Pick your characters"  (Canva page 107)
 *
 * What the page does
 *   · Group 1 (the stick puppets) is a real 3D model. When the visitor arrives it shows the BUNCH pose
 *     for HOLD_MS, then every puppet glides into the OPEN pose (standing in a row).
 *   · Group 5 (the SNAKE) is a real 3D model with 10 hinged pieces. It is visible from the first frame in the
 *     Canva pose and starts to slither SNAKE.startDelayMs after the visitor arrives (= the same moment the
 *     stick puppets start to move), then loops.
 *   · Group 4 (the ROOSTER) is a real 3D four-bar linkage (hen.glb): the body plate is the fixed frame, two
 *     equal links swing the head plate, so the head tips up and down like in the reference video.
 *   · Every puppet has a soft shadow on the "wall" behind it.
 *
 * Coordinates: ARTBOARD pixels of the 1440 × 900 Canva page (x right, y down).
 * ---------------------------------------------------------------------- */

export type Box = { x0: number; y0: number; x1: number; y1: number };

export const CHAR_TEXT = {
  number: "3.",
  title: "Pick your characters",
  paragraph: [
    "I explored different puppet mechanisms to give each",
    "character its own way of moving and being performed.",
  ],
  alt: "Five groups of puppets with different mechanisms: stick puppets, two dragon puppets, a rooster and a snake. The stick puppets begin bunched together and then stand in a row. The big dragon opens and closes in a loop with a one second pause each time. The rooster's head tips up and down on a four-bar linkage. The snake, built from ten hinged pieces, starts to slither.",
};

/* ---------------- timing ---------------- */
export const CHAR_HOLD_MS = 3000; //   the "bunch" is shown this long (client: 2–4 s) before the animation starts
export const CHAR_MOVE_MS = 1500; //   each puppet's own travel time, bunch → open
export const CHAR_STAGGER_MS = 70; //  delay between one puppet and the next

/* ---------------- files (put them in public/projects/puppet-theatre/characters/) ---------------- */
export const CHAR_BUNCH_URL = "/projects/puppet-theatre/characters/stick-puppets-bunch.glb";

/* Where the stick-puppet group sits on the Canva page. */
export const CHAR_STICKS_BOX: { bunch: Box; open: Box } = {
  bunch: { x0: 50, y0: 243, x1: 555, y1: 815 },
  open: { x0: 40, y0: 300, x1: 560, y1: 760 },
};

/* bounding boxes of the two poses in the model's own metres (x = right, y = up) */
export const CHAR_BOUNDS = {
  bunch: { x0: 0.4612, x1: 0.86645, y0: 0.76124, y1: 1.22326 },
  open: { x0: 0.40157, x1: 1.03477, y0: 0.77038, y1: 1.21646 },
};

export type CharPart = {
  key: string;
  deg: number;
  from: [number, number, number];
  to: [number, number, number];
  tex?: string;
  texFrac?: number;
  fallback?: string;
};
const T = "/projects/puppet-theatre/characters/";
export const CHAR_PARTS: CharPart[] = [
  { key: "alien", deg: 10, from: [63.03428, 0.25, -91.91638], to: [46.53143, 0.25, -85.88097], tex: T + "tex-mouse.jpg", texFrac: 0.5, fallback: "#b9b8a8" }, //   mouse
  { key: "Body249", deg: 20, from: [56.17312, -0.75, -87.86419], to: [92.89809, 0.25, -84.26565], tex: T + "tex-truck.jpg", texFrac: 0.5, fallback: "#3f69ac" }, //  truck
  { key: "dance fig", deg: -15, from: [79.98363, -0.75, -85.84137], to: [79.01627, 0.25, -86.93475], tex: T + "tex-dancer.jpg", texFrac: 0.55, fallback: "#c46e5f" }, // dancer
  { key: "dino", deg: 0, from: [68.81683, 0.25, -88.48945], to: [63.81683, 0.25, -88.48945], tex: T + "tex-dino.jpg", texFrac: 0.6, fallback: "#336663" }, //  dino
  { key: "honeybee", deg: -20, from: [82.8974, 0.25, -94.22108], to: [54.87837, 0.25, -87.27646], tex: T + "tex-bee.jpg", texFrac: 0.3, fallback: "#e3ce6f" }, // bee
  { key: "Body284", deg: 0, from: [70.21675, 0.25, -108.34562], to: [65.21675, 0.25, -108.34562] },
  { key: "Body285", deg: -15, from: [74.66432, -0.75, -104.90377], to: [78.81192, 0.25, -106.72436] },
  { key: "Body286", deg: 10, from: [65.65813, 0.25, -109.52658], to: [46.05745, 0.25, -103.67925] },
  { key: "Body287", deg: -20, from: [75.58315, 0.25, -108.65688], to: [52.94255, 0.25, -103.34329] },
  { key: "Body288", deg: 20, from: [62.60452, -0.75, -106.56354], to: [92.54606, 0.25, -104.03696] },
];

/* ---------------- shadow (px of the artboard) ---------------- */
export const CHAR_SHADOW = {
  dx: -34,
  dy: 30,
  depth: 80,
  opacity: 0.24,
  blur: 10,
};

/* ---------------------------------------------------------------------------------------------
 * SNAKE  (group 5 on the Canva page)
 *
 * The file snake.glb holds 10 flat pieces, 9 rivets and 2 wooden sticks. In the file the snake faces
 * RIGHT; on the Canva page the head is on the LEFT, so the component turns the whole model 180° in its
 * own plane (this keeps every piece un-mirrored). Nothing else about the geometry is changed.
 *
 * `order` = the pieces from the HEAD to the TAIL, named exactly as inside the .glb.
 * `textures[i]` = the client's colour picture for piece i  (her file names:  1,10 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9)
 *     1 red head · 2 yellow · 3 green · 4 dark teal · 5 navy · 6 light blue · 7 pink · 8 blue flecks · 9 white · 10 red tail
 * ------------------------------------------------------------------------------------------ */
const SM = T + "snake-materials/";
export const CHAR_SNAKE = {
  url: T + "snake.glb",

  /* CLIENT CHANGE: the snake now sits in the bottom-right corner so that no part touches another model.
     Clear of the small dragon (its box ends at x = 945), the hen (its box ends at y = 470) and the edges of the
     canvas (right margin 40 px, bottom margin 50 px). The sticks may still rise above the box. */
  box: { x0: 970, y0: 455, x1: 1400, y1: 850 } as Box,

  /* motion */
  startDelayMs: CHAR_HOLD_MS, //  starts 3 s after arrival — the moment the stick puppets start to move
  rampMs: 1200, //                the swing grows smoothly from 0 → full, so there is no jerk at the start
  periodMs: 4800, //              one full fold + stretch cycle; the loop is seamless
  swingDeg: 80, //                how far a joint folds at most around its rivet (bigger = deeper fold)
  phase: 0.8, //                  delay between neighbouring joints, in radians (the fold travels head → tail)
  envMin: 0.6, //                 the tail end folds this share of the head end (1 = every joint the same)
  rootPiece: 9, //                this piece (counted from the head, 0…9) is held still: 9 = the tail, as in the reference

  /* look */
  texSpan: 0.09, //               metres of snake covered by ONE picture: smaller = bigger speckles
  brightness: 1, //               1 = the pictures exactly as photographed (same as the dragons). 1.06 = a touch brighter
  rivetColor: "#c9e8e6",

  order: [
    "snake part (7)", // 1  head
    "snake part (1)", // 2  zig-zag
    "snake part (8)", // 3  holes
    "snake part (3)", // 4
    "snake part (6)", // 5
    "snake part", //     6  zig-zag
    "snake part (2)", // 7  holes
    "snake part (5)", // 8
    "Body232", //        9
    "snake part (4)", // 10 tail
  ],
  textures: [
    SM + "snake-1-red.jpg",
    SM + "snake-2-yellow.jpg",
    SM + "snake-3-green.jpg",
    SM + "snake-4-teal.jpg",
    SM + "snake-5-navy.jpg",
    SM + "snake-6-lightblue.jpg",
    SM + "snake-7-pink.jpg",
    SM + "snake-8-blue.jpg",
    SM + "snake-9-white.jpg",
    SM + "snake-1-red.jpg",
  ],
  fallback: ["#d6452b", "#e3c75c", "#4cd36b", "#176c5c", "#243d78", "#3fb4f0", "#e7b4c4", "#4a74c4", "#e8eaf0", "#d6452b"],
};

/* ---------------------------------------------------------------------------------------------
 * ROOSTER  (group 4 on the Canva page)  —  hen.glb      (client: "Hen is perfect" → unchanged)
 *
 * The file holds a FOUR-BAR LINKAGE: 4 plates + 4 rivets (all flat, all in the x / y plane; z = thickness).
 *
 *        head plate  (A-B)   ← the "coupler": it carries the comb, the eye holes and the beak
 *           ●R4 ─ short link (A-C) ─ ●R1        R4, R3 = rivets on the head plate
 *           ●R3 ─ long  link (B-D) ─ ●R2        R1, R2 = rivets on the body plate
 *        body plate  (C-D)   ← the "frame": held still, like the hand in the reference video
 *
 * Both links are 112.6 mm long, but the rivets are 43.1 mm apart on the body plate and only 23.9 mm apart
 * on the head plate ("different distances between the two sidebars" in the video). That makes the head TIP as
 * well as slide: it points up, then down, while the body plate does not move.
 *
 * The component finds every plate and rivet by its position (not by its name), turns the short link around
 * R1 by an angle δ, and solves where the long link must be so that the head plate stays rigid.
 * δ is allowed from −30° to +18° before the linkage locks, so the loop uses −24° … +14°.
 * ------------------------------------------------------------------------------------------ */
export const CHAR_ROOSTER = {
  url: T + "hen.glb",

  /* Canva box of the whole hen at rest (comb tip → tail tip). The model is 134 × 280 mm = the same 0.48 ratio. */
  box: { x0: 1120, y0: 128, x1: 1285, y1: 470 } as Box,

  /* motion */
  startDelayMs: CHAR_HOLD_MS + 400, // starts just after the snake, so the page does not move everything at once
  rampMs: 1200, //                     the swing grows smoothly from 0 → full, so there is no jerk at the start
  periodMs: 3400, //                   one full nod (up → down → up); the loop is seamless
  midDeg: -5, //                       centre of the nod, in degrees of the short link (0 = the Canva pose)
  swingDeg: 19, //                     ± the nod around the centre. Keep midDeg ± swingDeg inside −30 … +18

  /* look: the client sent no colour picture for the rooster, so a speckled terracotta paper is drawn in code
     (sampled from the Canva render). `texture` is the client's paper picture; set it to null to fall back to it. */
  texture: T + "hen-paper.jpg" as string | null,
  baseColor: "#cf6a56",
  speckleLight: "#f6dfd4",
  speckleDark: "#7b3029",
  texSpan: 0.16, //                    metres of hen covered by ONE picture: smaller = bigger speckles
  /* a tiny brightness step per plate, as in the Canva render (head lightest, body plate darkest) */
  tint: { head: 1, longLink: 0.97, shortLink: 0.94, body: 0.9 },
  rivetColor: "#cfe6e8",
};

/* Nothing is pending any more — every group on the Canva page is now built. Kept so old imports still work. */
export const CHAR_PENDING: { id: string; label: string; box: Box }[] = [];