"use client";
/* components/ProjectScene.tsx
 *
 * Project eight · pages 110 + 111 of her Canva file.
 *
 *   PAGE 110  "For example:" + the HAPPENS card, big and centred.
 *   after 2 s the card shrinks and settles top-right (card box 1166, 90 · 184 × 260) and PAGE 111 takes over:
 *   text on the left, the cloud in the middle, the elements on both sides.
 *
 * 3D (three.js, loaded only when this page mounts)
 *   · ONE file: magnet_final_.glb holds the cloud, rod, wooden ball, the 4 cloud magnets and all 8 elements.
 *   · the WHOLE mobile (cloud + rod + wooden ball) turns together: front → back (shows its 2 back magnets) →
 *     front (shows its 2 front magnets). Plays ONCE when page 111 appears.
 *   · the elements float very gently, grow slightly on hover.
 *   · click an element → it flies to the SELECTED magnet and snaps on. Click an attached element → it goes home.
 *     Click a magnet ring → select that point. Click a different element on a full point → it replaces it.
 *   · "Turn the cloud around" shows the back side, which has two more magnets.
 *   · the instruction line has the SAME hand-drawn underline as Fabrication (/public/nav-underline.png).
 *
 * The root <section> carries data-hiw-step="interpret" so the fixed BUILD / COMPOSE / INTERPRET / PERFORM
 * timeline keeps INTERPRET lit. CSS prefix "ps-". Do NOT put opacity / transform / filter on .ps-page or .ps-frame.
 */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type * as T from "three";
import type { SceneData } from "../data/puppetScene";
import HowItWorksNav from "./HowItWorksNav";

/* ------------------------------ TUNING ------------------------------ */
const COLOR_INK = "#000";
const COLOR_RING = 0xd98a1b; // the ring that marks the selected magnet

/* her Canva page is 1440 × 900; the phone layout is a 720 × 900 board.
   S = how many design-px one model unit (≈ 1 mm of the real cloud) is worth → the cloud's size.
   cloudBottom = y of the cloud's bottom edge (design px from the top): a SMALLER number moves cloud + stick UP.
   centers = where each element rests (centre of the element, design px, y measured from the top). */
type Pt = [number, number];
type Design = { W: number; H: number; S: number; cloudX: number; cloudBottom: number; centers: Record<string, Pt> };
const DESIGN: { desktop: Design; compact: Design } = {
  desktop: {
    W: 1440, H: 900, S: 31, cloudX: 716, cloudBottom: 610, // was 692: the whole cloud + stick sits 82 px higher
    centers: {
      sun: [205, 468], moon: [385, 470], "thunder-1": [170, 720], "thunder-2": [395, 715],
      "star-big": [1105, 475], "star-small": [1330, 498], bird: [1055, 720], drop: [1295, 715],
    },
  },
  compact: {
    W: 720, H: 900, S: 18, cloudX: 360, cloudBottom: 400,
    centers: {
      sun: [100, 640], moon: [245, 640], "star-big": [410, 640], "star-small": [600, 640],
      "thunder-1": [100, 790], "thunder-2": [240, 790], bird: [410, 790], drop: [600, 790],
    },
  },
};

const CAM_DIST = 2400; // long lens → almost flat, like her Canva page
const HOME_SCALE = 0.73; // loose elements are drawn smaller than life (as on her Canva page) and grow to full size on the cloud
const HOME_SCALE_BY_ID: Record<string, number> = { moon: 0.77, drop: 1 };
const FLOAT_PX = 3.5; // how far a loose element drifts up / down
const HOVER_GROW = 0.1; // +10 % on hover
const FLY_MS = 900; // element → magnet
const FLIP_MS = 1400; // "turn the cloud around" button
const INTRO_DELAY_MS = 900; // after page 111 starts
const INTRO_TURN_MS = 1500; // each half-turn of the intro
const INTRO_HOLD_MS = 600; // pause on the back side
const MAGNET_T = 0.001; // magnet thickness in model space (0.1 unit)
/* the ring that marks a magnetic point, and the invisible click area around it (model-space: 0.01 = 1 unit ≈ 31 design px) */
const RING_R = 0.0078; // ring radius. It was 0.0105, so it is about 25% smaller. Lower number = smaller circle.
const HIT_R = 0.0095; // click area, a little bigger than the ring (was 0.0125)
/* underline under the instruction line: distance from the text's bottom edge to the bottom of the underline strip
   (design px). More negative = the line sits lower. Same idea as INTRO_UL_OFFSET in Fabrication. */
const UL_OFFSET = -12;

/* names inside magnet_final_.glb (spaces / brackets are ignored when matching) */
const PARTS = {
  cloud: "cloud (2) (1)",
  rod: "Body277",
  ball: "Body276 (1)",
  cloudMagnets: ["Body12", "Body13", "Body28", "Body29"],
};
type TexKey = keyof SceneData["textures"];
type ElDef = { id: string; mesh: string; magnet?: string; tex?: TexKey; fallback: string };
const ELEMENTS: ElDef[] = [
  { id: "sun", mesh: "sun (1)", magnet: "Body280", tex: "sun", fallback: "#E9C646" },
  { id: "moon", mesh: "moon (1)", magnet: "Body281", tex: "moon", fallback: "#B8BDC4" },
  { id: "star-big", mesh: "star (2)", magnet: "Body282", tex: "star", fallback: "#B8A88C" },
  { id: "star-small", mesh: "star (1) (1)", magnet: "Body283", tex: "star", fallback: "#B8A88C" },
  { id: "thunder-1", mesh: "thunder (1) (1)", magnet: "Body279", tex: "thunder", fallback: "#E9C646" },
  { id: "thunder-2", mesh: "thunder (2)", magnet: "Body278", tex: "thunder", fallback: "#E9C646" },
  { id: "bird", mesh: "Body247", magnet: "Body27", tex: "bird", fallback: "#E8A9B8" },
  { id: "drop", mesh: "waterdrop", tex: "drop", fallback: "#4DB3E6" },
];

/* ------------------------------ types / helpers ------------------------------ */
type Face = "front" | "back";
type Phase = "idle" | "example" | "scene";
type Api = { activate: (id: string) => void; flip: () => void; requestIntro: () => void };
type Slot = {
  id: number; face: Face; pos: T.Vector3; quat: T.Quaternion; occupant: string | null; ring: T.Mesh; hit: T.Mesh;
};
type Anim = {
  t0: number; dur: number; fromP: T.Vector3; fromQ: T.Quaternion; fromS: number;
  toP: T.Vector3; toQ: T.Quaternion; toS: number;
};
type El = {
  id: string; grp: T.Group; inner: T.Group; meshes: T.Mesh[];
  at: "home" | "slot"; slot: number | null;
  home: T.Vector3; off: T.Vector3; hs: number; phase: number; h: number; snapT: number; anim: Anim | null;
};

const cssVars = (v: Record<string, string | number>): CSSProperties => v as unknown as CSSProperties;
const at = (x: number, y: number, extra: Record<string, string | number> = {}) => cssVars({ "--x": x, "--y": y, ...extra });
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/* ================================================================== */
export default function ProjectScene({ data }: { data: SceneData }) {
  const rootRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<Api | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [ready, setReady] = useState(false);
  const [faceBack, setFaceBack] = useState(false);
  const [failed, setFailed] = useState(false);

  /* ---------- page 110 appears → after holdMs it turns into page 111 ---------- */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        const e = entries[0];
        if (e && e.isIntersecting) {
          io.disconnect();
          setPhase("example");
          timer = window.setTimeout(() => setPhase("scene"), data.holdMs);
        }
      },
      { threshold: 0.55 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [data.holdMs]);

  /* ---------- page 111 → start the cloud's intro turn (once) ---------- */
  useEffect(() => {
    if (phase === "scene" && ready) apiRef.current?.requestIntro();
  }, [phase, ready]);

  /* ---------- the 3D scene ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = sceneRef.current;
    const root = rootRef.current;
    if (!canvas || !host || !root) return;

    let disposed = false;
    const disposers: (() => void)[] = [];
    const timeouts: number[] = [];

    (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        if (disposed) return;

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const mq = window.matchMedia("(max-width: 1099.98px), (max-height: 639.98px)");

        /* ---------- renderer / camera / light ---------- */
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        disposers.push(() => renderer.dispose());

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(20, 1.6, 100, CAM_DIST + 2000);
        scene.add(new THREE.AmbientLight(0xffffff, 1.9));
        const sun = new THREE.DirectionalLight(0xffffff, 1.4);
        sun.position.set(-600, 900, 1500);
        scene.add(sun);

        /* ---------- load the model ---------- */
        const gltf = await new GLTFLoader().loadAsync(data.model);
        if (disposed) return;

        const rig = new THREE.Group(); // everything lives in here; scaled so 1 model unit = S design px
        scene.add(rig);
        rig.add(gltf.scene);
        rig.updateMatrixWorld(true);

        const byName = new Map<string, T.Mesh>();
        gltf.scene.traverse((o: T.Object3D) => {
          const m = o as T.Mesh;
          if (!m.isMesh) return;
          byName.set(norm(m.name), m);
          const orig = (m.userData as { name?: string }).name;
          if (orig) byName.set(norm(orig), m);
        });
        const need = (n: string): T.Mesh => {
          const m = byName.get(norm(n));
          if (!m) throw new Error(`Model part not found: "${n}"`);
          return m;
        };
        const box = (o: T.Object3D) => new THREE.Box3().setFromObject(o);

        /* ---------- materials: the file's plastics are black → paint them with her sheet photos ---------- */
        const materials: T.Material[] = [];
        const texCache = new Map<string, T.Texture>();
        const texLoader = new THREE.TextureLoader();
        const aniso = renderer.capabilities.getMaxAnisotropy();
        disposers.push(() => {
          materials.forEach((m) => m.dispose());
          texCache.forEach((t) => t.dispose());
        });

        /* flat projection: the picture covers the shape without stretching */
        const planarUV = (mesh: T.Mesh) => {
          const g = mesh.geometry as T.BufferGeometry;
          const pos = g.getAttribute("position");
          g.computeBoundingBox();
          const b = g.boundingBox as T.Box3;
          const size = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) || 1;
          const uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) {
            uv[i * 2] = (pos.getX(i) - b.min.x) / size;
            uv[i * 2 + 1] = 1 - (pos.getZ(i) - b.min.z) / size;
          }
          g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        };
        /* sphere projection for the wooden ball (poles on the rod's axis, so the pinch is hidden by the rod).
           The photo is mirrored once around the equator, so there is no visible seam. */
        const sphereUV = (mesh: T.Mesh) => {
          const src = mesh.geometry as T.BufferGeometry;
          const g = src.index ? src.toNonIndexed() : src; // un-shared vertices, so the wrap-around seam can be fixed per triangle
          if (g !== src) {
            src.dispose();
            mesh.geometry = g;
          }
          g.computeBoundingBox();
          const b = g.boundingBox as T.Box3;
          const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2;
          const pos = g.getAttribute("position");
          const uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) {
            const dx = pos.getX(i) - cx, dy = pos.getY(i) - cy, dz = pos.getZ(i) - cz;
            const len = Math.hypot(dx, dy, dz) || 1;
            uv[i * 2] = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * 2;
            uv[i * 2 + 1] = Math.acos(Math.min(1, Math.max(-1, dz / len))) / Math.PI;
          }
          for (let t = 0; t + 2 < pos.count; t += 3) {
            const mx = Math.max(uv[t * 2], uv[(t + 1) * 2], uv[(t + 2) * 2]);
            for (let j = 0; j < 3; j++) if (mx - uv[(t + j) * 2] > 1) uv[(t + j) * 2] += 2; // triangle crosses the seam
          }
          g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        };
        const paint = (mesh: T.Mesh, color: string, url?: string, kind: "planar" | "sphere" = "planar", roughness = 0.78) => {
          const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
          materials.push(mat);
          mesh.material = mat;
          if (!url) return;
          if (kind === "sphere") sphereUV(mesh);
          else planarUV(mesh);
          const apply = (tx: T.Texture) => {
            mat.map = tx;
            mat.color.set(0xffffff);
            mat.needsUpdate = true;
          };
          const cached = texCache.get(url);
          if (cached) apply(cached);
          else
            texLoader.load(
              url,
              (tx: T.Texture) => {
                tx.colorSpace = THREE.SRGBColorSpace;
                tx.anisotropy = aniso;
                if (kind === "sphere") tx.wrapS = THREE.MirroredRepeatWrapping;
                texCache.set(url, tx);
                apply(tx);
              },
              undefined,
              () => console.warn("[ProjectScene] texture not found:", url)
            );
        };

        /* ---------- the cloud: one pivot that turns on the rod ---------- */
        const cloud = need(PARTS.cloud);
        const cloudBox = box(cloud);
        const cc = cloudBox.getCenter(new THREE.Vector3());
        const rod = need(PARTS.rod);
        const ball = need(PARTS.ball);
        const rodBox = box(rod);
        const rodSize = rodBox.getSize(new THREE.Vector3());
        const rodCenter = rodBox.getCenter(new THREE.Vector3());
        const magnetInfo = PARTS.cloudMagnets.map((n) => {
          const m = need(n);
          const b = box(m);
          return { m, b, c: b.getCenter(new THREE.Vector3()) };
        });

        /* cloud + rod + ball + magnets all sit inside this pivot, so the WHOLE thing turns together */
        const pivot = new THREE.Group();
        pivot.position.set(cc.x, 0, cc.z);
        rig.add(pivot);
        pivot.updateMatrixWorld(true);
        [cloud, rod, ball, ...magnetInfo.map((i) => i.m)].forEach((o) => pivot.attach(o));
        paint(cloud, "#2D43A5", data.textures.cloud);
        paint(ball, "#B07A45", data.textures.wood, "sphere", 0.5); // wooden ball: its grain is seen moving while it turns

        /* the rod continues up past the top of the page */
        const extLen = 0.9;
        const ext = new THREE.Mesh(new THREE.CylinderGeometry(rodSize.x / 2, rodSize.x / 2, extLen, 20), rod.material);
        ext.position.set(rodCenter.x - cc.x, rodBox.max.y + extLen / 2, rodCenter.z - cc.z);
        pivot.add(ext);
        disposers.push(() => ext.geometry.dispose());

        /* ---------- the four magnetic points (2 front, 2 back) ---------- */
        const faceOf = (c: T.Vector3): Face => (c.z > cc.z ? "front" : "back");
        const sorted = [...magnetInfo].sort((a, b) => {
          const fa = faceOf(a.c), fb = faceOf(b.c);
          return fa === fb ? a.c.x - b.c.x : fa === "front" ? -1 : 1;
        });
        const yAxis = new THREE.Vector3(0, 1, 0);
        const slots: Slot[] = sorted.map((s, i) => {
          const face = faceOf(s.c);
          const sign = face === "front" ? 1 : -1;
          const outer = face === "front" ? s.b.max.z : s.b.min.z; // the magnet's outer face
          const quat = new THREE.Quaternion();
          if (face === "back") quat.setFromAxisAngle(yAxis, Math.PI);
          /* where an element's own magnet centre ends up when it is snapped on */
          const pos = new THREE.Vector3(s.c.x - cc.x, s.c.y, outer + (sign * MAGNET_T) / 2 - cc.z);

          const ring = new THREE.Mesh(
            new THREE.RingGeometry(RING_R, RING_R + 0.0008, 48),
            new THREE.MeshBasicMaterial({ color: COLOR_RING, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
          );
          ring.position.set(pos.x, pos.y, outer + sign * 0.0002 - cc.z);
          ring.quaternion.copy(quat);
          ring.renderOrder = 20;
          ring.visible = false;

          const hit = new THREE.Mesh(
            new THREE.CircleGeometry(HIT_R, 24),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
          );
          hit.position.set(pos.x, pos.y, outer + sign * 0.0003 - cc.z);
          hit.quaternion.copy(quat);

          pivot.add(ring, hit);
          disposers.push(() => {
            ring.geometry.dispose(); (ring.material as T.Material).dispose();
            hit.geometry.dispose(); (hit.material as T.Material).dispose();
          });
          const slot: Slot = { id: i, face, pos, quat, occupant: null, ring, hit };
          hit.userData.slot = slot;
          return slot;
        });

        /* ---------- the elements ---------- */
        const els: El[] = [];
        const byId = new Map<string, El>();
        ELEMENTS.forEach((def, idx) => {
          const body = byName.get(norm(def.mesh));
          if (!body) {
          console.warn(
  "[ProjectScene] element not found in the model:", def.mesh,
  "\nAvailable names:", [...byName.keys()].join(" | ")
);
            return;
          }
          const mag = def.magnet ? byName.get(norm(def.magnet)) : undefined;
          const bb = box(body);
          const bc = bb.getCenter(new THREE.Vector3());
          /* anchor = the element's own magnet (or, when it has none, a point just behind it) */
          const anchor = mag ? box(mag).getCenter(new THREE.Vector3()) : new THREE.Vector3(bc.x, bc.y, bb.min.z - MAGNET_T / 2);

          const grp = new THREE.Group();
          grp.position.copy(anchor);
          rig.add(grp);
          grp.updateMatrixWorld(true);
          const inner = new THREE.Group();
          grp.add(inner);
          inner.attach(body);
          if (mag) inner.attach(mag);
          paint(body, def.fallback, def.tex ? data.textures[def.tex] : undefined);

          const meshes = mag ? [body, mag] : [body];
          const el: El = {
            id: def.id, grp, inner, meshes, at: "home", slot: null,
            home: new THREE.Vector3(), off: new THREE.Vector3(anchor.x - bc.x, anchor.y - bc.y, 0),
            hs: HOME_SCALE_BY_ID[def.id] ?? HOME_SCALE, phase: idx * 1.37, h: 0, snapT: -1, anim: null,
          };
          el.home.z = anchor.z;
          meshes.forEach((m) => (m.userData.el = el));
          els.push(el);
          byId.set(def.id, el);
        });
        scene.remove(gltf.scene);

        /* ---------- layout (desktop board / phone board) ---------- */
        let design = mq.matches ? DESIGN.compact : DESIGN.desktop;
        let k = design.S * 100; // rig-space → design px
        const toLocal = (px: number, py: number) =>
          new THREE.Vector3((px - rig.position.x) / k, (design.H - py - rig.position.y) / k, 0);

        const applyLayout = () => {
          design = mq.matches ? DESIGN.compact : DESIGN.desktop;
          k = design.S * 100;
          camera.fov = (2 * Math.atan(design.H / 2 / CAM_DIST) * 180) / Math.PI;
          camera.aspect = design.W / design.H;
          camera.position.set(design.W / 2, design.H / 2, CAM_DIST);
          camera.lookAt(design.W / 2, design.H / 2, 0);
          camera.updateProjectionMatrix();
          rig.scale.setScalar(k);
          rig.position.set(design.cloudX - cc.x * k, design.H - design.cloudBottom - cloudBox.min.y * k, -cc.z * k);
          for (const el of els) {
            const c = design.centers[el.id] ?? [design.W / 2, design.H - 80];
            const l = toLocal(c[0], c[1]);
            el.home.set(l.x + el.off.x * el.hs, l.y + el.off.y * el.hs, el.home.z);
            if (el.at === "home" && !el.anim) {
              el.grp.position.copy(el.home);
              el.grp.scale.setScalar(el.hs);
            }
          }
        };
        applyLayout();
        const onMq = () => applyLayout();
        mq.addEventListener("change", onMq);
        disposers.push(() => mq.removeEventListener("change", onMq));

        const resize = () => {
          const w = host.clientWidth, h = host.clientHeight;
          if (w && h) renderer.setSize(w, h, false);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);
        disposers.push(() => ro.disconnect());

        /* ---------- state ---------- */
        let selected = 0;
        let introDone = false;
        let introScheduled = false;
        let hoverEl: El | null = null;
        let visible = false;
        let rot: { from: number; to: number; t0: number; dur: number; done?: () => void } | null = null;
        const visibleFace = (): Face => (Math.cos(pivot.rotation.y) >= 0 ? "front" : "back");
        const freeOn = (f: Face) => slots.find((s) => s.face === f && !s.occupant);
        const firstOn = (f: Face) => slots.find((s) => s.face === f) as Slot;
        const select = (id: number) => { selected = id; };

        const rotateTo = (to: number, dur: number, done?: () => void) => {
          rot = { from: pivot.rotation.y, to, t0: performance.now(), dur: reduce ? 1 : dur, done };
        };

        const flyTo = (el: El, dest: "home" | "slot", slot?: Slot) => {
          (dest === "slot" ? pivot : rig).attach(el.grp); // keeps its place on screen, changes only its parent
          el.at = dest;
          el.slot = slot ? slot.id : null;
          el.anim = {
            t0: performance.now(), dur: reduce ? 1 : FLY_MS,
            fromP: el.grp.position.clone(), fromQ: el.grp.quaternion.clone(), fromS: el.grp.scale.x,
            toP: dest === "slot" ? (slot as Slot).pos : el.home,
            toQ: dest === "slot" ? (slot as Slot).quat : new THREE.Quaternion(),
            toS: dest === "slot" ? 1 : el.hs,
          };
        };
        const sendHome = (el: El) => {
          if (el.slot !== null) slots[el.slot].occupant = null;
          flyTo(el, "home");
        };
        const attach = (el: El) => {
          const slot = slots[selected];
          if (slot.occupant && slot.occupant !== el.id) {
            const other = byId.get(slot.occupant);
            if (other) sendHome(other);
          }
          slot.occupant = el.id;
          flyTo(el, "slot", slot);
          const next = freeOn(visibleFace());
          if (next) select(next.id);
        };
        const activate = (el: El) => {
          if (!introDone) return;
          if (el.at === "slot") {
            const was = el.slot as number;
            sendHome(el);
            select(was);
          } else attach(el);
        };

        const flip = () => {
          if (!introDone || rot) return;
          const toBack = Math.cos(pivot.rotation.y) >= 0;
          setFaceBack(toBack);
          rotateTo(toBack ? Math.PI : 0, FLIP_MS, () => {
            const f: Face = toBack ? "back" : "front";
            select((freeOn(f) ?? firstOn(f)).id);
          });
        };

        const playIntro = () => {
          if (reduce) {
            introDone = true;
            select(firstOn("front").id);
            return;
          }
          rotateTo(Math.PI, INTRO_TURN_MS, () => {
            setFaceBack(true);
            timeouts.push(
              window.setTimeout(() => {
                setFaceBack(false);
                rotateTo(0, INTRO_TURN_MS, () => {
                  introDone = true;
                  select(firstOn("front").id);
                });
              }, INTRO_HOLD_MS)
            );
          });
        };

        apiRef.current = {
          activate: (id) => { const el = byId.get(id); if (el) activate(el); },
          flip,
          requestIntro: () => {
            if (introScheduled) return;
            introScheduled = true;
            timeouts.push(window.setTimeout(playIntro, INTRO_DELAY_MS));
          },
        };
        disposers.push(() => { apiRef.current = null; });

        /* ---------- pointer ---------- */
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const pick = (e: MouseEvent): { el?: El; slot?: Slot } | null => {
          const r = canvas.getBoundingClientRect();
          pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
          raycaster.setFromCamera(pointer, camera);
          const vis = visibleFace();
          const objs: T.Object3D[] = [];
          for (const el of els) {
            if (el.at === "slot" && slots[el.slot as number].face !== vis) continue; // hidden behind the cloud
            objs.push(...el.meshes);
          }
          for (const s of slots) if (s.face === vis) objs.push(s.hit);
          const hit = raycaster.intersectObjects(objs, false)[0];
          if (!hit) return null;
          return { el: hit.object.userData.el as El | undefined, slot: hit.object.userData.slot as Slot | undefined };
        };
        const onMove = (e: PointerEvent) => {
          if (!introDone) return;
          const p = pick(e);
          hoverEl = p?.el ?? null;
          canvas.style.cursor = p ? "pointer" : "default";
        };
        const onLeave = () => { hoverEl = null; canvas.style.cursor = "default"; };
        const onClick = (e: MouseEvent) => {
          if (!introDone) return;
          const p = pick(e);
          if (!p) return;
          if (p.el) activate(p.el);
          else if (p.slot) select(p.slot.id);
        };
        canvas.addEventListener("pointermove", onMove);
        canvas.addEventListener("pointerleave", onLeave);
        canvas.addEventListener("click", onClick);
        disposers.push(() => {
          canvas.removeEventListener("pointermove", onMove);
          canvas.removeEventListener("pointerleave", onLeave);
          canvas.removeEventListener("click", onClick);
        });

        /* only draw while the page is on screen */
        const io = new IntersectionObserver((en: IntersectionObserverEntry[]) => { visible = !!en[0]?.isIntersecting; }, { threshold: 0 });
        io.observe(root);
        disposers.push(() => io.disconnect());

        /* ---------- frame loop ---------- */
        let raf = 0;
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          if (!visible) return;

          if (rot) {
            const u = clamp01((now - rot.t0) / rot.dur);
            pivot.rotation.y = rot.from + (rot.to - rot.from) * easeSine(u);
            if (u >= 1) { const d = rot.done; rot = null; d?.(); }
          }

          const floatAmp = reduce ? 0 : FLOAT_PX / k;
          for (const el of els) {
            let pulse = 1;
            if (el.anim) {
              const a = el.anim;
              const u = clamp01((now - a.t0) / a.dur);
              const e = easeCubic(u);
              el.grp.position.lerpVectors(a.fromP, a.toP, e);
              el.grp.quaternion.copy(a.fromQ).slerp(a.toQ, e);
              el.grp.scale.setScalar(a.fromS + (a.toS - a.fromS) * e);
              pulse = 1 + 0.16 * Math.sin(Math.PI * u); // comes a little closer while it flies
              if (u >= 1) { el.anim = null; el.snapT = now; }
            } else if (el.snapT > 0) {
              const v = (now - el.snapT) / 300;
              if (v < 1) pulse = 1 + 0.06 * Math.sin(Math.PI * v) * (1 - v); // the "click" of the magnets
              else el.snapT = -1;
            }

            const target = hoverEl === el ? 1 : 0;
            el.h += (target - el.h) * 0.2;
            const grow = el.at === "home" ? HOVER_GROW : 0.05;
            el.inner.scale.setScalar((1 + grow * el.h) * pulse);

            if (el.at === "home" && !el.anim) {
              el.inner.position.y = Math.sin(now * 0.0011 + el.phase) * floatAmp;
              el.inner.rotation.z = reduce ? 0 : Math.sin(now * 0.0008 + el.phase * 1.7) * 0.03;
            } else {
              el.inner.position.y *= 0.85;
              el.inner.rotation.z *= 0.85;
            }
          }

          const vis = visibleFace();
          for (const s of slots) {
            const on = introDone && !rot && s.face === vis;
            s.ring.visible = on;
            if (on) {
              const mat = s.ring.material as T.MeshBasicMaterial;
              if (s.id === selected) {
                const p = Math.sin(now * 0.004);
                mat.opacity = 0.8 + 0.2 * p;
                s.ring.scale.setScalar(1 + 0.05 * p);
              } else {
                mat.opacity = 0.28;
                s.ring.scale.setScalar(1);
              }
            }
          }
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(frame);
        disposers.push(() => cancelAnimationFrame(raf));

        setReady(true);
      } catch (err) {
        console.error("[ProjectScene] could not start the 3D scene:", err);
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      timeouts.forEach((t) => window.clearTimeout(t));
      disposers.forEach((d) => d());
    };
  }, [data.model, data.textures]);

  const stateCls = `${phase !== "idle" ? " is-example" : ""}${phase === "scene" ? " is-scene" : ""}`;

  return (
    <section
      ref={rootRef}
      className={`pd-page ps-page${stateCls}`}
      data-hiw-step="interpret"
      aria-label="Puppet theatre — change the scene"
      style={cssVars({ "--ps-ink": COLOR_INK, "--ps-ul-offset": UL_OFFSET })}
    >
      <div className="ps-frame">
        {/* ------------------------- page 111 text ------------------------- */}
        <div className="ps-copy">
          <HowItWorksNav active="interpret" stack="tablet" show={phase === "scene"} />
          <h2 className="ps-title ps-abs ps-r" style={at(90, 89, { "--d": 0 })}>
            {data.heading}
          </h2>

          <div className="ps-body ps-abs ps-r" style={at(90, 128, { "--d": 1 })}>
            <p className="ps-text">
              {data.paragraph.map((t: string, i: number) => (
                <span key={i} className="ps-line">
                  {t}
                  {i < data.paragraph.length - 1 ? " " : null}
                </span>
              ))}
            </p>
          </div>

          {/* instruction line with the same hand-drawn underline as Fabrication */}
          <div className="ps-ins ps-abs ps-r" style={at(90, 258, { "--d": 2 })}>
            <p className="ps-text ps-strong">
              <span className="ps-ul-text">
                {data.instruction}
                <span className="ps-ul" aria-hidden="true" />
              </span>
            </p>
          </div>
        </div>

        {/* ------------------------- card + 3D scene ------------------------- */}
        <div className="ps-scene" ref={sceneRef}>
          <svg className="ps-shadow" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <polygon points="448,0 700,0 738,332 716,342" fill="#000" fillOpacity="0.12" />
            <polygon points="473,264 530,264 736,338 700,352" fill="#000" fillOpacity="0.08" />
          </svg>

          <canvas
            ref={canvasRef}
            className="ps-canvas"
            role="img"
            aria-label="A cloud mobile with magnets. Choose a sun, moon, star, thunder, bird or rain to attach to it."
          />

          <p className="ps-lab">{data.exampleLabel}</p>

          <div className="ps-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.card.src} alt={data.card.alt} draggable={false} decoding="async" />
          </div>

          <button
            type="button"
            className="ps-flip ps-r"
            style={cssVars({ "--d": 5 })}
            onClick={() => apiRef.current?.flip()}
            disabled={!ready}
          >
            {faceBack ? data.flip.toFront : data.flip.toBack}
          </button>

          {failed ? <p className="ps-fail">The 3D preview could not load.</p> : null}

          {/* keyboard / screen-reader way to do the same as clicking */}
          <ul className="ps-sr">
            {Object.entries(data.names).map(([id, name]) => (
              <li key={id}>
                <button type="button" onClick={() => apiRef.current?.activate(id)}>
                  Attach or remove: {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <noscript>
        <style>{`.ps-r,.ps-card,.ps-lab{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
/* ===================== shared (and STACKED, <1100px wide or <640px tall) ===================== */
.ps-page {
  --u: 1px; --ease: cubic-bezier(.22, 1, .36, 1); background: #fff;
  /* card + labels, in design px (desktop 1440 × 900) */
  --cw: 346; --ch: 484;          /* the big card on page 110 */
  --ex: 547; --ey: 231;          /* …its position */
  --fx: 1166; --fy: 90; --fs: .532; /* …where it settles on page 111 (box 184 × 258) */
  --lx: 547; --ly: 184;          /* "For example:" */
  --flx: 716; --fly: 836;        /* the turn-around button, centred (low, so it never covers attached elements) */
}
.ps-title { margin: 0; font-size: 18px; line-height: 30px; font-weight: 500; letter-spacing: 0; color: var(--ps-ink); }
.ps-text  { margin: 0; font-size: 16px; line-height: 26px; font-weight: 400; letter-spacing: 0; color: var(--ps-ink); text-align: left; }
.ps-strong { font-weight: 500; }
.ps-ins { width: max-content; max-width: 100%; }

/* same hand-drawn underline as Fabrication (/public/nav-underline.png).
   The text hugs its own box, so the underline is exactly as wide as the text. Always visible once the text is in.
   The PNG is a square canvas with the stroke at ~62.4% of its height → scaled to the text width and shifted so the
   stroke lands in the middle of a 12-design-px strip. */
.ps-ul-text { display: inline-block; position: relative; white-space: nowrap; }
.ps-ul {
  position: absolute; left: 0; right: 0;
  bottom: calc(var(--ps-ul-offset) * var(--u));
  height: calc(12 * var(--u));
  background-image: url('/nav-underline.png');
  background-size: 100% auto;
  background-position: center 62.4%;
  background-repeat: no-repeat;
  pointer-events: none;
}

.ps-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; opacity: 0; pointer-events: none; transition: opacity 1s ease .5s; touch-action: manipulation; }
.is-scene .ps-canvas { opacity: 1; pointer-events: auto; }
.ps-shadow { display: none; }

/* page 110 label + card */
.ps-lab {
  position: absolute; z-index: 4; margin: 0; left: calc(var(--u) * var(--lx)); top: calc(var(--u) * var(--ly));
  font-size: max(14px, calc(var(--u) * 18)); line-height: calc(var(--u) * 30); font-weight: 500; color: var(--ps-ink); white-space: nowrap;
  opacity: 0; transition: opacity .9s var(--ease) .2s;
}
.is-example .ps-lab { opacity: 1; }
.is-scene .ps-lab { opacity: 0; transition: opacity .5s ease; }

.ps-card {
  position: absolute; z-index: 4; left: 0; top: 0; pointer-events: none;
  width: calc(var(--u) * var(--cw)); height: calc(var(--u) * var(--ch));
  transform-origin: 0 0;
  transform: translate(calc(var(--u) * var(--ex)), calc(var(--u) * var(--ey))) scale(1);
  opacity: 0; transition: opacity .9s var(--ease), transform 1.4s cubic-bezier(.77, 0, .18, 1);
}
.ps-card img { display: block; width: 100%; height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none; }
.is-example .ps-card { opacity: 1; }
.is-scene .ps-card { transform: translate(calc(var(--u) * var(--fx)), calc(var(--u) * var(--fy))) scale(var(--fs)); }

/* turn-around button */
.ps-flip {
  position: absolute; z-index: 5; left: calc(var(--u) * var(--flx)); top: calc(var(--u) * var(--fly));
  margin: 0; padding: 8px 18px; border: 1px solid var(--ps-ink); border-radius: 999px; background: #fff; color: var(--ps-ink);
  font: inherit; font-size: 14px; line-height: 20px; font-weight: 400; cursor: pointer; white-space: nowrap;
  -webkit-tap-highlight-color: transparent; translate: -50% 0;
}
.ps-flip:disabled { cursor: default; opacity: .4 !important; }
@media (hover: hover) and (pointer: fine) { .ps-flip:not(:disabled):hover { background: var(--ps-ink); color: #fff; } }
.ps-flip:focus-visible { outline: 2px solid var(--ps-ink); outline-offset: 3px; }
.ps-fail { position: absolute; z-index: 5; left: 0; right: 0; top: 50%; margin: 0; text-align: center; font-size: 14px; color: #666; }

/* screen-reader / keyboard list */
.ps-sr { position: absolute; z-index: 6; left: 0; bottom: 0; margin: 0; padding: 0; list-style: none; }
.ps-sr button { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ps-sr button:focus-visible { width: auto; height: auto; margin: 0; padding: 6px 10px; clip: auto; background: #fff; color: #000; border: 2px solid #000; position: static; display: block; }

/* reveal of the page-111 pieces */
.ps-r {
  opacity: 0; transform: translate3d(0, 14px, 0);
  transition: opacity .9s var(--ease), transform 1.1s var(--ease);
  transition-delay: calc(var(--d, 0) * 110ms + 350ms);
}
.is-scene .ps-r { opacity: 1; transform: none; }
.ps-flip.ps-r { transform: none; }

/* ===================== STACKED (<1100px wide or <640px tall) ===================== */
@media (max-width: 1099.98px), (max-height: 639.98px) {
  .ps-page {
    --sw: min(calc(100cqw - 32px), 34rem); --u: calc(var(--sw) / 720);
    --cw: 300; --ch: 420; --ex: 210; --ey: 230; --fx: 590; --fy: 24; --fs: .3667; --lx: 210; --ly: 188; --flx: 360; --fly: 505;
    scroll-snap-align: none; scroll-snap-stop: normal; padding: var(--header-h) 16px 64px;
  }
  .ps-frame { width: var(--sw); margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
  .ps-copy { display: flex; flex-direction: column; gap: 16px; padding-top: 28px; }
  .ps-abs { position: static; }
  .ps-title { margin-bottom: -4px; text-wrap: balance; }
  .ps-text { text-wrap: pretty; }
  .ps-line { display: inline; }
  .ps-ul-text { white-space: normal; }
  .ps-ul { bottom: -9px; height: 12px; }
  .ps-scene { position: relative; width: 100%; aspect-ratio: 720 / 900; }
  .ps-flip { font-size: 13px; padding: 7px 14px; }
}

/* ===================== DESKTOP: her 1440 × 900 composition, scaled to fit one screen ===================== */
@media (min-width: 1100px) and (min-height: 640px) {
  .ps-page {
    --u: min(1px, calc(100cqw / 1440), calc(var(--page-h) / 900));
    height: var(--page-h); display: grid; place-items: center;
    scroll-snap-align: start; scroll-snap-stop: always;
  }
  .ps-frame { position: relative; width: calc(var(--u) * 1440); height: calc(var(--u) * 900); }
  .ps-copy { display: contents; }
  .ps-scene { position: absolute; inset: 0; }

  .ps-abs { position: absolute; z-index: 3; left: calc(var(--u) * var(--x)); top: calc(var(--u) * var(--y)); margin: 0; pointer-events: none; }
  .ps-title { font-size: calc(var(--u) * 18); line-height: calc(var(--u) * 30); white-space: nowrap; }
  .ps-text  { font-size: calc(var(--u) * 16); line-height: calc(var(--u) * 26); }
  .ps-line  { display: block; white-space: nowrap; } /* her line breaks, kept exactly */
  .ps-flip { font-size: calc(var(--u) * 14); line-height: calc(var(--u) * 20); padding: calc(var(--u) * 8) calc(var(--u) * 18); }

  .ps-shadow {
    display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none;
    filter: blur(5px); opacity: 0; transition: opacity 1.4s ease .5s;
  }
  .is-scene .ps-shadow { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .ps-r, .ps-card, .ps-lab, .ps-canvas, .ps-shadow { transition: none !important; }
  .ps-r { transform: none; }
}
`;