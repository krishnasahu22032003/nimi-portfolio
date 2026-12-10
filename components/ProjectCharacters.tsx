"use client";

/* components/ProjectCharacters.tsx   (or src/components/ProjectCharacters.tsx)
 *
 * Project eight — COMPOSE · "3. Pick your characters"  (Canva page 107)
 *
 * · 1440 × 900 artboard scaled by --cu, one WebGL canvas, three.js loaded on demand,
 *   nothing starts until the section is near the screen.
 * · Orthographic camera measured in artboard pixels → every box lands exactly where it is on Canva.
 * · Arrival: stick puppets show the BUNCH pose for CHAR_HOLD_MS, then glide (staggered) to the OPEN pose.
 * · DRAGON 1 (big) is a real SCISSOR (lazy-tongs) mechanism, visible folded from the first frame; it opens
 *   during the 2 s before the puppets reach their final position (data/dragonMechanism.ts).
 *   CLIENT CHANGE: it then LOOPS forever: open → 1 s pause → close → 1 s pause → open → …
 * · DRAGON 2 (small) is stationary, visible from the first frame.
 * · SNAKE is the real snake.glb: 10 flat pieces joined by 9 rivets, hanging from 2 wooden sticks.
 *   It sits in the Canva pose from the first frame and starts to slither with the stick puppets, then loops.
 *   CLIENT CHANGE: it now sits in the bottom-right corner (see CHAR_SNAKE.box) and touches no other model.
 * · ROOSTER is the real hen.glb: a FOUR-BAR LINKAGE (client: "Hen is perfect" → unchanged).
 * · prefers-reduced-motion: no animation, final poses are shown straight away.
 *
 * Needs:  three · data/puppetCharacters.ts · data/dragonMechanism.ts
 * Files:  public/projects/puppet-theatre/characters/
 *           stick-puppets-bunch.glb, dragon.glb, snake.glb, hen.glb, tex-*.jpg
 *           dragon-materials/dragon1-{blue,yellow,red,green}.jpg
 *           dragon-materials/dragon2-{pink,orange,light}.jpg
 *           snake-materials/snake-{1-red,2-yellow,3-green,4-teal,5-navy,6-lightblue,7-pink,8-blue,9-white}.jpg
 */

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type * as ThreeNS from "three";
import {
  CHAR_BOUNDS,
  CHAR_BUNCH_URL,
  CHAR_HOLD_MS,
  CHAR_MOVE_MS,
  CHAR_PARTS,
  CHAR_ROOSTER,
  CHAR_SHADOW,
  CHAR_SNAKE,
  CHAR_STAGGER_MS,
  CHAR_STICKS_BOX,
  CHAR_TEXT,
} from "../data/puppetCharacters";
import type { Box } from "../data/puppetCharacters";
import { DRAGON_BAR_ORDER, DRAGON_FRAMES } from "../data/dragonMechanism";
import HowItWorksNav from "./HowItWorksNav";

/* ------------------------------ TUNING (artboard px, 1440 × 900) ------------------------------ */
const NUM_X = 108; //   "3."
const TITLE_X = 126; // "Pick your characters"
const HEAD_Y = 90; //   top of the heading line (its centre is y = 104, as on Canva)
const PARA_X = 91;
const PARA_Y = 138; //  top of the first paragraph line (line centres 151 / 177 on Canva)
const CANVAS_TOP = 96;
const CANVAS_BOTTOM = 900;
const DESIGN_W = 1440;

/* Dragons: both use the same GLB, only the paper materials differ. Boxes are measured on the Canva page. */
const DRAGON_GLB_URL = "/projects/puppet-theatre/characters/dragon.glb";
/* CLIENT CHANGE: both dragons moved slightly up (big dragon 40 px, small dragon 30 px) */
const DRAGON1_BOX: Box = { x0: 540, y0: 188, x1: 1047, y1: 420 };
const DRAGON2_BOX: Box = { x0: 585, y0: 478, x1: 945, y1: 638 };
const DRAGON_ARRIVAL_MS = 2000; // the scissor opens (and closes) in 2 s; the first opening ends when the puppets arrive
const DRAGON_PAUSE_MS = 1000; //   CLIENT CHANGE: gap between two dragon motions (open → 1 s → close → 1 s → open …)
const DRAGON_TEX_SPAN = 150; //   GLB units covered by one picture: smaller = bigger speckles

const DM = "/projects/puppet-theatre/characters/dragon-materials/";
/* Order = DRAGON_BAR_ORDER: Body1 head+neck · .001 centre · .002 · .003 · .004 tail · .005 end bar. */
const DRAGON1_TEXTURES = [
  DM + "dragon1-blue.jpg",
  DM + "dragon1-yellow.jpg",
  DM + "dragon1-red.jpg",
  DM + "dragon1-green.jpg",
  DM + "dragon1-green.jpg",
  DM + "dragon1-blue.jpg",
];
const DRAGON2_TEXTURES = [
  DM + "dragon2-pink.jpg", //   Body1      head + neck
  DM + "dragon2-light.jpg", //  Body1.001  centre bar
  DM + "dragon2-orange.jpg", // Body1.002
  DM + "dragon2-pink.jpg", //   Body1.003
  DM + "dragon2-orange.jpg", // Body1.004  tail
  DM + "dragon2-orange.jpg", // Body1.005
];
const DRAGON1_FALLBACK = ["#243d78", "#e3c75c", "#c94f3c", "#176c5c", "#176c5c", "#243d78"];
const DRAGON2_FALLBACK = ["#e7a9bd", "#d9d7d0", "#c96e59", "#e7a9bd", "#c96e59", "#c96e59"];

/* phones: the canvas turns into one tall column (design width 720) */
const NARROW_BELOW = 700;
const NARROW_W = 720;
const NARROW_ROW_H = 1040;
const NARROW_PAD = 24;
const NARROW_SNAKE_H = 440; //   extra height under the dragons for the snake (phones only)
const NARROW_ROOSTER_H = 430; // extra height under the snake for the rooster (phones only)

/* lighting */
const LIGHT_HEMI = 2.2;
const LIGHT_FRONT = 1.5;
const LIGHT_SHADOW = 0.35;

const START_MARGIN = "1500px";

const cssVars = (vars: Record<string, string | number>): CSSProperties => vars as unknown as CSSProperties;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOut = (x: number) => x * x * (3 - 2 * x);
const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const norm = (s: string) => s.toLowerCase().replace(/\.\d+$/, "").replace(/[^a-z0-9]/g, "");

/* three.js strips "." from node names ("Body1.001" → "Body1001"); the original name lives in userData.name */
const origName = (o: ThreeNS.Object3D) => ((o.userData as { name?: string }).name ?? o.name) || "";

/** Scale and centre that make a model box (metres) fill a page box (px) with "contain". */
export function fitBox(page: Box, b: { x0: number; x1: number; y0: number; y1: number }) {
  const w = page.x1 - page.x0;
  const h = page.y1 - page.y0;
  return {
    k: Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0)),
    cx: (page.x0 + page.x1) / 2,
    cy: (page.y0 + page.y1) / 2,
  };
}

/** CLIENT CHANGE — big dragon loop.
 *  open (2 s) → hold open 1 s → close (2 s) → hold closed 1 s → open … forever.
 *  elapsed = ms since the dragon's first motion started. Returns 0 (folded) … 1 (open). */
export function dragonLoopProgress(elapsed: number) {
  if (elapsed <= 0) return 0;
  const M = DRAGON_ARRIVAL_MS;
  const G = DRAGON_PAUSE_MS;
  const t = elapsed % (2 * (M + G));
  if (t < M) return t / M; //                       opening
  if (t < M + G) return 1; //                       pause, fully open
  if (t < 2 * M + G) return 1 - (t - M - G) / M; // closing
  return 0; //                                      pause, folded
}

export default function ProjectCharacters() {
  const outerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  /* reveal once, when the section first appears */
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        entries.forEach((e: IntersectionObserverEntry) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* the 3D scene — starts only when the section is near the screen */
  useEffect(() => {
    const host = hostRef.current;
    const outer = outerRef.current;
    const cv = canvasRef.current;
    if (!host || !outer || !cv) return;

    let disposed = false;
    let started = false;
    let raf = 0;
    let teardown: (() => void) | null = null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const boot = async () => {
      try {
        await yieldToMain();
        if (disposed) return;
        const [THREE, { GLTFLoader }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
        ]);
        if (disposed) return;

        /* ---------- renderer, scene, lights ---------- */
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.VSMShadowMap;
        const dom = renderer.domElement;
        dom.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
        host.appendChild(dom);

        const scene = new THREE.Scene();
        /* scene units = artboard px; scene y = −(artboard y) */
        const camera = new THREE.OrthographicCamera(0, DESIGN_W, -CANVAS_TOP, -CANVAS_BOTTOM, 1, 4000);
        camera.position.set(0, 0, 1500);

        scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, LIGHT_HEMI));
        const front = new THREE.DirectionalLight(0xffffff, LIGHT_FRONT);
        front.position.set(0, 0, 1000);
        scene.add(front);

        const sun = new THREE.DirectionalLight(0xffffff, LIGHT_SHADOW);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.radius = CHAR_SHADOW.blur;
        sun.shadow.blurSamples = 16;
        sun.shadow.bias = -0.0005;
        scene.add(sun, sun.target);

        const wall = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.ShadowMaterial({ opacity: CHAR_SHADOW.opacity })
        );
        wall.receiveShadow = true;
        scene.add(wall);

        /* ---------- load the models and the colour pictures ---------- */
        const loader = new GLTFLoader();
        const texLoader = new THREE.TextureLoader();
        const texCache = new Map<string, ThreeNS.Texture | null>();
        const getTex = (url: string) =>
          texLoader
            .loadAsync(url)
            .then((t: ThreeNS.Texture) => {
              t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
              t.wrapS = THREE.MirroredRepeatWrapping; // mirrored → no visible seam if a bar is longer than the picture
              t.wrapT = THREE.MirroredRepeatWrapping;
              texCache.set(url, t);
              return t;
            })
            .catch((err: unknown) => {
              console.error("[ProjectCharacters] texture missing:", url, err);
              texCache.set(url, null);
              return null;
            });

        const urls = Array.from(
          new Set([
            ...CHAR_PARTS.map((p) => p.tex).filter((u): u is string => !!u),
            ...DRAGON1_TEXTURES,
            ...DRAGON2_TEXTURES,
            ...CHAR_SNAKE.textures,
            ...(CHAR_ROOSTER.texture ? [CHAR_ROOSTER.texture] : []),
          ])
        );

        const [gltf, dragonGltf, snakeGltf, henGltf] = await Promise.all([
          loader.loadAsync(CHAR_BUNCH_URL),
          loader.loadAsync(DRAGON_GLB_URL),
          loader.loadAsync(CHAR_SNAKE.url),
          /* the rooster is optional: if hen.glb is missing the rest of the page still works */
          loader.loadAsync(CHAR_ROOSTER.url).catch((err: unknown) => {
            console.error("[ProjectCharacters] rooster model missing:", CHAR_ROOSTER.url, err);
            return null;
          }),
          Promise.all(urls.map(getTex)),
        ] as const);

        if (disposed) {
          renderer.dispose();
          dom.remove();
          return;
        }
        await yieldToMain();

        /* ---------- build the stick puppets ---------- */
        const byKey = new Map<string, ThreeNS.Mesh>();
        gltf.scene.traverse((o: ThreeNS.Object3D) => {
          const m = o as ThreeNS.Mesh;
          if (m.isMesh) byKey.set(norm(origName(m)), m);
        });

        type Part = { key: string; mesh: ThreeNS.Mesh; deg: number; a: ThreeNS.Vector3; b: ThreeNS.Vector3 };
        const parts: Part[] = [];
        const ownMats: ThreeNS.Material[] = [];

        // Each wooden control stick uses exactly the same stagger/progress as its puppet.
        const STICK_TO_PUPPET: Record<string, string> = {
          Body284: "dino",
          Body285: "dance fig",
          Body286: "alien",
          Body287: "honeybee",
          Body288: "Body249",
        };
        const PUPPET_ORDER = ["alien", "Body249", "dance fig", "dino", "honeybee"];
        const puppetOrderIndex = new Map<string, number>(PUPPET_ORDER.map((key, index): [string, number] => [key, index]));
        const getAnimationIndex = (key: string) => puppetOrderIndex.get(STICK_TO_PUPPET[key] ?? key) ?? 0;

        CHAR_PARTS.forEach((def) => {
          const mesh = byKey.get(norm(def.key));
          if (!mesh) {
            console.warn(`[ProjectCharacters] "${def.key}" not found in ${CHAR_BUNCH_URL}`);
            return;
          }
          const s = mesh.scale.x; // the file stores every piece at scale 10
          const g = mesh.geometry;
          g.translate(-def.from[0], -def.from[1], -def.from[2]); // the pivot is the piece's centre
          const tex = def.tex ? texCache.get(def.tex) ?? null : null;
          if (def.tex) {
            if (tex) {
              /* planar picture projection in the plate's own plane: the swatch moves with the piece */
              const img = tex.image as { width: number; height: number };
              const iw = img.width;
              const ih = img.height;
              const mn = Math.min(iw, ih);
              const pos = g.getAttribute("position");
              let ext = 0;
              for (let i = 0; i < pos.count; i++) ext = Math.max(ext, Math.abs(pos.getX(i)), Math.abs(pos.getZ(i)));
              ext *= 2;
              const f = def.texFrac ?? 0.6;
              const uv = new Float32Array(pos.count * 2);
              for (let i = 0; i < pos.count; i++) {
                uv[i * 2] = 0.5 + (pos.getX(i) / ext) * f * (mn / iw);
                uv[i * 2 + 1] = 0.5 + (-pos.getZ(i) / ext) * f * (mn / ih);
              }
              g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
            }
            const mat = new THREE.MeshStandardMaterial({
              map: tex,
              color: tex ? 0xffffff : def.fallback ?? "#999999",
              roughness: 0.72,
              metalness: 0,
              side: THREE.DoubleSide,
            });
            mesh.material = mat;
            ownMats.push(mat);
          } else {
            (mesh.material as ThreeNS.MeshStandardMaterial).side = THREE.DoubleSide;
          }
          mesh.castShadow = true;
          mesh.receiveShadow = false;
          const a = new THREE.Vector3(def.from[0] * s, def.from[1] * s, def.from[2] * s);
          const b = new THREE.Vector3(def.to[0] * s, def.to[1] * s, def.to[2] * s);
          mesh.position.copy(a);
          parts.push({ key: def.key, mesh, deg: def.deg, a, b });
        });

        const holder = new THREE.Group(); // scale = px per metre, position = page position
        holder.add(gltf.scene);
        scene.add(holder);

        /* ---------- the two dragons (same GLB, different paper) ---------- */
        type DragonRig = {
          root: ThreeNS.Group;
          model: ThreeNS.Group;
          bars: ThreeNS.Object3D[]; //   6 bar groups, in DRAGON_BAR_ORDER
          rivets: ThreeNS.Object3D[]; // 8 rivet groups, Body4 … Body4.007
          rivetY: number[];
          finalX: number;
          finalY: number;
          baseWidth: number;
          baseHeight: number;
        };

        const planarUv = (geometry: ThreeNS.BufferGeometry) => {
          const position = geometry.getAttribute("position");
          if (!position) return;
          let minX = Infinity;
          let minZ = Infinity;
          let maxZ = -Infinity;
          for (let i = 0; i < position.count; i++) {
            minX = Math.min(minX, position.getX(i));
            minZ = Math.min(minZ, position.getZ(i));
            maxZ = Math.max(maxZ, position.getZ(i));
          }
          const uv = new Float32Array(position.count * 2);
          for (let i = 0; i < position.count; i++) {
            uv[i * 2] = ((position.getX(i) - minX) * 10) / DRAGON_TEX_SPAN;
            uv[i * 2 + 1] = ((maxZ - position.getZ(i)) * 10) / DRAGON_TEX_SPAN;
          }
          geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        };

        const rivetMat = new THREE.MeshStandardMaterial({ color: 0xe8eff0, roughness: 0.38, metalness: 0.25 });
        ownMats.push(rivetMat);

        const makeDragon = (textures: string[], fallback: string[]): DragonRig => {
          const model = dragonGltf.scene.clone(true) as ThreeNS.Group;
          const top = model.children[0]; // the single root node of the CAD file
          const ownerOf = (o: ThreeNS.Object3D) => {
            let n: ThreeNS.Object3D = o;
            while (n.parent && n.parent !== top) n = n.parent;
            return n;
          };

          const barOwner: (ThreeNS.Object3D | null)[] = DRAGON_BAR_ORDER.map(() => null);
          const rivetList: { n: number; owner: ThreeNS.Object3D; mesh: ThreeNS.Mesh }[] = [];

          model.traverse((object: ThreeNS.Object3D) => {
            const mesh = object as ThreeNS.Mesh;
            if (!mesh.isMesh) return;
            const name = origName(mesh);
            mesh.castShadow = true;
            mesh.receiveShadow = false;
            mesh.geometry = mesh.geometry.clone();

            const barIndex = DRAGON_BAR_ORDER.indexOf(name);
            if (barIndex >= 0) {
              barOwner[barIndex] = ownerOf(mesh);
              planarUv(mesh.geometry);
              const texture = texCache.get(textures[barIndex]) ?? null;
              const material = new THREE.MeshBasicMaterial({
                map: texture,
                color: texture ? 0xffffff : fallback[barIndex],
                side: THREE.DoubleSide,
                toneMapped: false,
              });
              mesh.material = material;
              ownMats.push(material);
              return;
            }
            const rm = /^Body4(?:\.(\d+))?$/.exec(name);
            if (rm) {
              mesh.material = rivetMat;
              rivetList.push({ n: rm[1] ? parseInt(rm[1], 10) : 0, owner: ownerOf(mesh), mesh });
            }
          });

          rivetList.sort((a, b) => a.n - b.n);
          if (barOwner.some((b) => !b)) console.warn("[ProjectCharacters] dragon: some bars were not found.");
          if (rivetList.length !== 8) console.warn(`[ProjectCharacters] Expected 8 dragon rivets, found ${rivetList.length}.`);

          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          bounds.getSize(size);
          bounds.getCenter(center);

          const root = new THREE.Group();
          model.position.sub(center);
          root.add(model);
          root.visible = true; // present from the very first frame
          scene.add(root);

          return {
            root,
            model,
            bars: barOwner.filter((b): b is ThreeNS.Object3D => !!b),
            rivets: rivetList.map((r) => r.owner),
            rivetY: rivetList.map((r) => r.owner.position.y),
            finalX: 0,
            finalY: 0,
            baseWidth: size.x,
            baseHeight: size.y,
          };
        };

        const dragon1 = makeDragon(DRAGON1_TEXTURES, DRAGON1_FALLBACK);
        const dragon2 = makeDragon(DRAGON2_TEXTURES, DRAGON2_FALLBACK);

        const LAST = DRAGON_FRAMES.length - 1;
        const setScissor = (rig: DragonRig, open: number) => {
          const f = (1 - clamp(open, 0, 1)) * LAST;
          const i0 = Math.floor(f);
          const i1 = Math.min(i0 + 1, LAST);
          const k = f - i0;
          const A = DRAGON_FRAMES[i0];
          const B = DRAGON_FRAMES[i1];
          rig.bars.forEach((g, i) => {
            const a = lerp(A[0][i][0], B[0][i][0], k);
            g.rotation.set(0, -a, 0);
            g.position.set(lerp(A[0][i][1], B[0][i][1], k), 0, lerp(A[0][i][2], B[0][i][2], k));
          });
          rig.rivets.forEach((g, i) => {
            g.position.set(lerp(A[1][i][0], B[1][i][0], k), rig.rivetY[i], lerp(A[1][i][1], B[1][i][1], k));
          });
        };

        /* progress 0 → 1 : folded → extended (Canva pose) */
        const setDragonPose = (progress: number) => setScissor(dragon1, easeInOut(clamp(progress, 0, 1)));

        /* ---------- the SNAKE: 10 hinged pieces · 9 rivets · 2 sticks (snake.glb) ----------
           Every vertex is "baked" once into one common frame: the model turned 180° in its own plane (in the file
           the snake faces right, on Canva the head is on the left). After that each piece / rivet / stick sits in
           a Group whose matrix is rebuilt every frame from ONE forward-kinematics chain:

              piece(i+1) = piece(i) · T(rivet) · Rz(angle) · T(−rivet)       ← turns around its own rivet

           so a piece can never drift away from its neighbour: they share the same pivot point. */
        const makeSnake = () => {
          const SN = CHAR_SNAKE;
          const NP = SN.order.length; // 10 pieces
          const NJ = NP - 1; //           9 joints (rivets)

          snakeGltf.scene.updateMatrixWorld(true);
          const turn = new THREE.Matrix4().makeRotationZ(Math.PI);

          type Baked = {
            name: string;
            mesh: ThreeNS.Mesh;
            geo: ThreeNS.BufferGeometry;
            box: ThreeNS.Box3;
            centre: ThreeNS.Vector3;
          };
          const baked: Baked[] = [];
          snakeGltf.scene.traverse((o: ThreeNS.Object3D) => {
            const m = o as ThreeNS.Mesh;
            if (!m.isMesh) return;
            const geo = m.geometry.clone();
            geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(turn, m.matrixWorld));
            geo.computeBoundingBox();
            const box = (geo.boundingBox as ThreeNS.Box3).clone();
            baked.push({ name: origName(m), mesh: m, geo, box, centre: box.getCenter(new THREE.Vector3()) });
          });

          const pieces = SN.order.map((n) => baked.find((b) => norm(b.name) === norm(n)));
          if (pieces.some((p) => !p)) {
            console.warn("[ProjectCharacters] snake: some pieces were not found in", SN.url, SN.order);
            return null;
          }
          const P = pieces as Baked[];
          const others = baked.filter((b) => !P.includes(b));
          const size = new THREE.Vector3();
          const sticks: Baked[] = [];
          const rivets: Baked[] = [];
          others.forEach((b) => (b.box.getSize(size).length() > 0.05 ? sticks : rivets).push(b));
          if (rivets.length !== NJ || sticks.length !== 2) {
            console.warn(`[ProjectCharacters] snake: expected ${NJ} rivets and 2 sticks, found ${rivets.length} / ${sticks.length}.`);
          }

          const snakeRoot = new THREE.Group(); // scale = px per metre, position = page position
          scene.add(snakeRoot);
          const snakeGeos: ThreeNS.BufferGeometry[] = [];
          const addGroup = (geo: ThreeNS.BufferGeometry, mat: ThreeNS.Material) => {
            const g = new THREE.Group();
            g.matrixAutoUpdate = false;
            const mesh = new THREE.Mesh(geo, mat);
            mesh.castShadow = true;
            mesh.receiveShadow = false;
            g.add(mesh);
            snakeRoot.add(g);
            snakeGeos.push(geo);
            return g;
          };

          /* planar picture projection in the plane of the snake (x / y). The picture is baked into each piece's
             own vertices, so it travels with the piece when it hinges. */
          const snakeUv = (geo: ThreeNS.BufferGeometry, tex: ThreeNS.Texture | null) => {
            const pos = geo.getAttribute("position");
            let minX = Infinity;
            let minY = Infinity;
            for (let i = 0; i < pos.count; i++) {
              minX = Math.min(minX, pos.getX(i));
              minY = Math.min(minY, pos.getY(i));
            }
            let fu = 1;
            let fv = 1;
            if (tex) {
              const img = tex.image as { width: number; height: number };
              const mn = Math.min(img.width, img.height);
              fu = mn / img.width; // keep the speckles round: the shorter side of the picture covers texSpan
              fv = mn / img.height;
            }
            const uv = new Float32Array(pos.count * 2);
            for (let i = 0; i < pos.count; i++) {
              uv[i * 2] = ((pos.getX(i) - minX) / SN.texSpan) * fu;
              uv[i * 2 + 1] = ((pos.getY(i) - minY) / SN.texSpan) * fv;
            }
            geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
          };

          /* the ten coloured pieces — unlit, so the colour is exactly the client's picture */
          const bright = SN.brightness;
          const pieceGroups = P.map((b, i) => {
            const tex = texCache.get(SN.textures[i]) ?? null;
            snakeUv(b.geo, tex);
            const mat = new THREE.MeshBasicMaterial({
              map: tex,
              color: tex ? new THREE.Color(bright, bright, bright) : new THREE.Color(SN.fallback[i]).multiplyScalar(bright),
              side: THREE.DoubleSide,
              toneMapped: false,
            });
            ownMats.push(mat);
            return addGroup(b.geo, mat);
          });

          /* which two pieces does each rivet join? → the two nearest ones (checked against the head → tail order) */
          const minDist = (geo: ThreeNS.BufferGeometry, x: number, y: number) => {
            const pos = geo.getAttribute("position");
            let best = Infinity;
            for (let i = 0; i < pos.count; i++) {
              const dx = pos.getX(i) - x;
              const dy = pos.getY(i) - y;
              const d = dx * dx + dy * dy;
              if (d < best) best = d;
            }
            return Math.sqrt(best);
          };

          const snakeRivetMat = new THREE.MeshStandardMaterial({ color: SN.rivetColor, roughness: 0.38, metalness: 0.25 });
          ownMats.push(snakeRivetMat);
          type Joint = { x: number; y: number; group: ThreeNS.Group | null };
          const joints: Joint[] = Array.from({ length: NJ }, () => ({ x: 0, y: 0, group: null }));
          rivets.forEach((r) => {
            const two = P.map((p, i): [number, number] => [minDist(p.geo, r.centre.x, r.centre.y), i])
              .sort((a, b) => a[0] - b[0])
              .slice(0, 2)
              .map((e) => e[1])
              .sort((a, b) => a - b);
            const j = two[0];
            if (two[1] - two[0] !== 1 || joints[j].group) {
              console.warn("[ProjectCharacters] snake: a rivet does not sit between two neighbouring pieces.", r.name, two);
              return;
            }
            joints[j] = { x: r.centre.x, y: r.centre.y, group: addGroup(r.geo, snakeRivetMat) };
          });
          if (joints.some((j) => !j.group)) {
            console.warn("[ProjectCharacters] snake: a joint has no rivet.");
            return null;
          }

          /* the two wooden sticks are glued to the head piece / the tail piece, as in the reference video:
             a hand moves the head stick (so it travels with the head), the tail stick is held still. */
          const stickRigs = sticks.map((b) => {
            const pos = b.geo.getAttribute("position");
            let mx = 0;
            let my = 0;
            for (let i = 0; i < pos.count; i++) {
              mx += pos.getX(i);
              my += pos.getY(i);
            }
            mx /= pos.count;
            my /= pos.count;
            let cov = 0;
            for (let i = 0; i < pos.count; i++) cov += (pos.getX(i) - mx) * (pos.getY(i) - my);
            const { min, max } = b.box;
            const ends =
              cov >= 0
                ? [new THREE.Vector3(min.x, min.y, 0), new THREE.Vector3(max.x, max.y, 0)]
                : [new THREE.Vector3(min.x, max.y, 0), new THREE.Vector3(max.x, min.y, 0)];
            let best = { d: Infinity, piece: 0 };
            ends.forEach((e) =>
              [0, NP - 1].forEach((pi) => {
                const d = minDist(P[pi].geo, e.x, e.y);
                if (d < best.d) best = { d, piece: pi };
              })
            );
            const mat = (b.mesh.material as ThreeNS.MeshStandardMaterial).clone(); // the maple colour from the file
            mat.side = THREE.DoubleSide;
            ownMats.push(mat);
            return { group: addGroup(b.geo, mat), piece: best.piece };
          });

          /* bounding boxes in the common frame (metres): the body = pieces + rivets, full = body + sticks */
          const body = new THREE.Box3();
          P.forEach((b) => body.union(b.box));
          rivets.forEach((b) => body.union(b.box));
          const full = body.clone();
          sticks.forEach((b) => full.union(b.box));

          /* ---------- forward kinematics ---------- */
          const Ms = P.map(() => new THREE.Matrix4());
          const mA = new THREE.Matrix4();
          const mB = new THREE.Matrix4();
          const mC = new THREE.Matrix4();
          const delta: number[] = new Array(NJ).fill(0);

          const hinge = (parent: ThreeNS.Matrix4, out: ThreeNS.Matrix4, j: number, angle: number) => {
            const J = joints[j];
            out
              .copy(parent)
              .multiply(mA.makeTranslation(J.x, J.y, 0))
              .multiply(mB.makeRotationZ(angle))
              .multiply(mC.makeTranslation(-J.x, -J.y, 0));
          };

          /* How the joints move (read from the reference video): the TAIL end is held still, the HEAD is led by a
             hand. The body folds up and stretches out again, and the fold travels along the body with a small delay
             from joint to joint. Neighbouring joints bend in opposite directions (zig-zag / concertina), so the
             links fold over each other like the paper snake. The head end swings most, the tail end least. */
          const jointSign = Array.from({ length: NJ }, (_, j) => (j % 2 === 0 ? -1 : 1));
          const jointGain = Array.from({ length: NJ }, (_, j) => SN.envMin + (1 - SN.envMin) * (1 - j / Math.max(NJ - 1, 1)));

          /** ms = time since the snake started to move · amp = 0…1 strength of the swing */
          const set = (ms: number, amp: number) => {
            const w = (2 * Math.PI * ms) / SN.periodMs;
            const swing = THREE.MathUtils.degToRad(SN.swingDeg) * amp;
            for (let j = 0; j < NJ; j++) {
              /* 0 = Canva pose … 1 = fully folded; pure cosine → the loop is seamless */
              const fold = 0.5 - 0.5 * Math.cos(w - j * SN.phase);
              delta[j] = swing * jointGain[j] * jointSign[j] * fold;
            }

            const R = clamp(Math.round(SN.rootPiece), 0, NP - 1);
            Ms[R].identity();
            for (let i = R + 1; i < NP; i++) hinge(Ms[i - 1], Ms[i], i - 1, -delta[i - 1]); // towards the tail
            for (let i = R - 1; i >= 0; i--) hinge(Ms[i + 1], Ms[i], i, delta[i]); //         towards the head

            pieceGroups.forEach((g, i) => {
              g.matrix.copy(Ms[i]);
              g.matrixWorldNeedsUpdate = true;
            });
            joints.forEach((J, j) => {
              if (!J.group) return;
              J.group.matrix.copy(Ms[j >= R ? j : j + 1]); // the rivet rides with the piece that is nearer to the root
              J.group.matrixWorldNeedsUpdate = true;
            });
            stickRigs.forEach((s) => {
              s.group.matrix.copy(Ms[s.piece]); // glued to its piece
              s.group.matrixWorldNeedsUpdate = true;
            });
          };

          /* ---------- placement on the page ---------- */
          const place = (narrow: boolean) => {
            if (!narrow) {
              /* Canva: the BODY (head tip → tail tip) fills the box width, its lowest edge sits on the box bottom.
                 The sticks rise above the box exactly as in the Canva render.
                 CLIENT CHANGE: the box is now in the bottom-right corner (data/puppetCharacters.ts). */
              const bx = SN.box;
              const s = (bx.x1 - bx.x0) / Math.max(body.max.x - body.min.x, 1e-6);
              snakeRoot.scale.setScalar(s);
              snakeRoot.position.set(bx.x0 - body.min.x * s, -bx.y1 - body.min.y * s, 2 - full.max.z * s);
            } else {
              /* phones: snake + both sticks, fitted under the dragons */
              const x0 = 28;
              const x1 = NARROW_W - 28;
              const y0 = NARROW_PAD + NARROW_ROW_H + 16;
              const y1 = NARROW_PAD * 2 + NARROW_ROW_H + NARROW_SNAKE_H - 16;
              const s = Math.min((x1 - x0) / (full.max.x - full.min.x), (y1 - y0) / (full.max.y - full.min.y));
              const c = full.getCenter(new THREE.Vector3());
              snakeRoot.scale.setScalar(s);
              snakeRoot.position.set((x0 + x1) / 2 - c.x * s, -(y0 + y1) / 2 - c.y * s, 2 - full.max.z * s);
            }
          };

          const dispose = () => snakeGeos.forEach((g) => g.dispose());
          set(0, 0); // Canva pose, visible from the very first frame
          return { set, place, dispose };
        };

        const snake = makeSnake();

        /* ---------- the ROOSTER: a four-bar linkage (hen.glb) ----------
           4 plates + 4 rivets, all flat in the x / y plane. Every vertex is baked once into the world frame
           (the file stores the hen lying down with a 90° turn and a 0.001 scale; matrixWorld undoes both).
           Each plate and rivet is found by its POSITION, not by its name, so renaming nodes in CAD can't break it.

              body plate  = the fixed frame (held still, like the hand in the video)
              short link  = turns around rivet R1 by the input angle δ
              head plate  = rides on the two links; rivets R4 / R3 sit on it
              long link   = turns around rivet R2; its angle is SOLVED so the head plate stays rigid

           Solving = the classic circle ∩ circle step: the end of the short link is C1; the head's other rivet must be
           d (head rivet spacing) away from C1 and L2 (long link length) away from R2. The branch (which of the two
           intersections) is the one the Canva pose is on, so it can never flip. */
        const makeRooster = () => {
          const RC = CHAR_ROOSTER;
          if (!henGltf) return null;
          henGltf.scene.updateMatrixWorld(true);

          type HenBaked = {
            geo: ThreeNS.BufferGeometry;
            box: ThreeNS.Box3;
            centre: ThreeNS.Vector3;
            size: number;
          };
          const baked: HenBaked[] = [];
          henGltf.scene.traverse((o: ThreeNS.Object3D) => {
            const m = o as ThreeNS.Mesh;
            if (!m.isMesh) return;
            const geo = m.geometry.clone();
            geo.applyMatrix4(m.matrixWorld);
            geo.computeBoundingBox();
            const box = (geo.boundingBox as ThreeNS.Box3).clone();
            baked.push({
              geo,
              box,
              centre: box.getCenter(new THREE.Vector3()),
              size: box.getSize(new THREE.Vector3()).length(),
            });
          });

          const plates = baked.filter((b) => b.size >= 0.05); // ≥ 5 cm: the four plates
          const rivetPieces = baked.filter((b) => b.size < 0.05); // < 5 cm: the four rivets
          if (plates.length !== 4 || rivetPieces.length !== 4) {
            console.warn(`[ProjectCharacters] rooster: expected 4 plates + 4 rivets, found ${plates.length} + ${rivetPieces.length}.`);
            baked.forEach((b) => b.geo.dispose());
            return null;
          }

          /* plates: lowest = body plate, highest = head plate; of the two links the left one is the short link */
          const plateByY = [...plates].sort((a, b) => a.centre.y - b.centre.y);
          const bodyPlate = plateByY[0];
          const headPlate = plateByY[3];
          const [shortLink, longLink] = [plateByY[1], plateByY[2]].sort((a, b) => a.centre.x - b.centre.x);

          /* rivets: the two lowest sit on the body plate, the two highest on the head plate; left one first */
          const rivetByY = [...rivetPieces].sort((a, b) => a.centre.y - b.centre.y);
          const [riv1, riv2] = [rivetByY[0], rivetByY[1]].sort((a, b) => a.centre.x - b.centre.x); // body plate
          const [riv4, riv3] = [rivetByY[2], rivetByY[3]].sort((a, b) => a.centre.x - b.centre.x); // head plate

          const R1 = riv1.centre;
          const R2 = riv2.centre;
          const R3 = riv3.centre;
          const R4 = riv4.centre;
          const L1 = Math.hypot(R4.x - R1.x, R4.y - R1.y); // short link length
          const L2 = Math.hypot(R3.x - R2.x, R3.y - R2.y); // long link length
          const D = Math.hypot(R3.x - R4.x, R3.y - R4.y); //  rivet spacing on the head plate
          const th0 = Math.atan2(R4.y - R1.y, R4.x - R1.x);
          const ph0 = Math.atan2(R3.y - R2.y, R3.x - R2.x);
          const cp0 = Math.atan2(R3.y - R4.y, R3.x - R4.x);

          const henRoot = new THREE.Group(); // scale = px per metre, position = page position
          scene.add(henRoot);
          const henGeos: ThreeNS.BufferGeometry[] = [];
          const addGroup = (geo: ThreeNS.BufferGeometry, mat: ThreeNS.Material) => {
            const g = new THREE.Group();
            g.matrixAutoUpdate = false;
            const mesh = new THREE.Mesh(geo, mat);
            mesh.castShadow = true;
            mesh.receiveShadow = false;
            g.add(mesh);
            henRoot.add(g);
            henGeos.push(geo);
            return g;
          };

          /* the paper: the client's picture if CHAR_ROOSTER.texture is set, otherwise a speckled terracotta drawn
             here (sampled from the Canva render): fine light flecks, a few dark ones, all leaning the same way */
          let paper: ThreeNS.Texture | null = RC.texture ? texCache.get(RC.texture) ?? null : null;
          let ownPaper: ThreeNS.Texture | null = null;
          if (!paper) {
            const N = 512;
            const canvas = document.createElement("canvas");
            canvas.width = N;
            canvas.height = N;
            const g = canvas.getContext("2d");
            if (g) {
              g.fillStyle = RC.baseColor;
              g.fillRect(0, 0, N, N);
              let seed = 20261203; // fixed seed → the same paper on every visit
              const rnd = () => {
                seed = (seed + 0x6d2b79f5) | 0;
                let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
              };
              const flecks = (colour: string, count: number, alpha: number) => {
                g.strokeStyle = colour;
                g.lineCap = "round";
                for (let i = 0; i < count; i++) {
                  const x = rnd() * N;
                  const y = rnd() * N;
                  const len = 2 + rnd() * 6;
                  const ang = -0.95 + (rnd() - 0.5) * 0.5;
                  g.globalAlpha = alpha * (0.45 + rnd() * 0.55);
                  g.lineWidth = 1 + rnd() * 1.3;
                  g.beginPath();
                  g.moveTo(x, y);
                  g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
                  g.stroke();
                }
                g.globalAlpha = 1;
              };
              flecks(RC.speckleDark, 2400, 0.5);
              flecks(RC.speckleLight, 2600, 0.8);
              ownPaper = new THREE.CanvasTexture(canvas);
              ownPaper.colorSpace = THREE.SRGBColorSpace;
              ownPaper.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
              ownPaper.wrapS = THREE.MirroredRepeatWrapping;
              ownPaper.wrapT = THREE.MirroredRepeatWrapping;
              paper = ownPaper;
            }
          }

          /* planar projection in the plane of the hen (x / y), baked into each plate's own vertices so the
             paper travels with the plate when it swings */
          const henUv = (geo: ThreeNS.BufferGeometry) => {
            const pos = geo.getAttribute("position");
            let minX = Infinity;
            let minY = Infinity;
            for (let i = 0; i < pos.count; i++) {
              minX = Math.min(minX, pos.getX(i));
              minY = Math.min(minY, pos.getY(i));
            }
            let fu = 1;
            let fv = 1;
            if (paper && paper.image) {
              const img = paper.image as { width: number; height: number };
              const mn = Math.min(img.width, img.height);
              fu = mn / img.width;
              fv = mn / img.height;
            }
            const uv = new Float32Array(pos.count * 2);
            for (let i = 0; i < pos.count; i++) {
              uv[i * 2] = ((pos.getX(i) - minX) / RC.texSpan) * fu;
              uv[i * 2 + 1] = ((pos.getY(i) - minY) / RC.texSpan) * fv;
            }
            geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
          };

          const plateGroup = (b: HenBaked, tint: number) => {
            henUv(b.geo);
            const mat = new THREE.MeshBasicMaterial({
              map: paper,
              color: paper ? new THREE.Color(tint, tint, tint) : new THREE.Color(RC.baseColor).multiplyScalar(tint),
              side: THREE.DoubleSide,
              toneMapped: false, // unlit: the colour is exactly what was drawn / photographed
            });
            ownMats.push(mat);
            return addGroup(b.geo, mat);
          };
          const gBody = plateGroup(bodyPlate, RC.tint.body);
          const gHead = plateGroup(headPlate, RC.tint.head);
          const gShort = plateGroup(shortLink, RC.tint.shortLink);
          const gLong = plateGroup(longLink, RC.tint.longLink);

          const henRivetMat = new THREE.MeshStandardMaterial({ color: RC.rivetColor, roughness: 0.38, metalness: 0.25 });
          ownMats.push(henRivetMat);
          const gR1 = addGroup(riv1.geo, henRivetMat);
          const gR2 = addGroup(riv2.geo, henRivetMat);
          const gR3 = addGroup(riv3.geo, henRivetMat);
          const gR4 = addGroup(riv4.geo, henRivetMat);

          /* bounding box of the hen at rest (metres) */
          const full = new THREE.Box3();
          baked.forEach((b) => full.union(b.box));

          /* ---------- the four-bar solver ---------- */
          const circles = (d: number) => {
            const th = th0 + d;
            const c1x = R1.x + L1 * Math.cos(th);
            const c1y = R1.y + L1 * Math.sin(th);
            const dx = R2.x - c1x;
            const dy = R2.y - c1y;
            const dist = Math.max(Math.hypot(dx, dy), 1e-9);
            const a = (D * D - L2 * L2 + dist * dist) / (2 * dist);
            const h = Math.sqrt(Math.max(D * D - a * a, 0)); // 0 only if the linkage were locked
            return {
              c1x,
              c1y,
              px: c1x + (a * dx) / dist,
              py: c1y + (a * dy) / dist,
              nx: -dy / dist,
              ny: dx / dist,
              h,
            };
          };
          const rest = circles(0);
          /* which side of the line (C1 → R2) the long link's head rivet is on in the Canva pose: keep that side */
          const side = (R3.x - rest.px) * rest.nx + (R3.y - rest.py) * rest.ny >= 0 ? 1 : -1;

          const mHead = new THREE.Matrix4();
          const mShort = new THREE.Matrix4();
          const mLong = new THREE.Matrix4();
          const mB = new THREE.Matrix4();
          const mC = new THREE.Matrix4();

          const midRad = THREE.MathUtils.degToRad(RC.midDeg);
          const swingRad = THREE.MathUtils.degToRad(RC.swingDeg);

          /** ms = time since the rooster started to move · amp = 0…1 strength of the nod */
          const set = (ms: number, amp: number) => {
            const w = (2 * Math.PI * ms) / RC.periodMs;
            const d = amp * (midRad + swingRad * Math.sin(w)); // amp = 0 → exactly the Canva pose
            const k = circles(d);
            const c2x = k.px + side * k.h * k.nx;
            const c2y = k.py + side * k.h * k.ny;

            const alpha = Math.atan2(c2y - k.c1y, c2x - k.c1x) - cp0; //   head plate turn
            const phi = Math.atan2(c2y - R2.y, c2x - R2.x) - ph0; //       long link turn

            /* head plate: turn around R4, then carry R4 to the end of the short link */
            mHead
              .makeTranslation(k.c1x, k.c1y, 0)
              .multiply(mB.makeRotationZ(alpha))
              .multiply(mC.makeTranslation(-R4.x, -R4.y, 0));
            /* links: each turns around its own rivet on the body plate */
            mShort
              .makeTranslation(R1.x, R1.y, 0)
              .multiply(mB.makeRotationZ(d))
              .multiply(mC.makeTranslation(-R1.x, -R1.y, 0));
            mLong
              .makeTranslation(R2.x, R2.y, 0)
              .multiply(mB.makeRotationZ(phi))
              .multiply(mC.makeTranslation(-R2.x, -R2.y, 0));

            gBody.matrix.identity(); //  the frame never moves
            gR1.matrix.identity();
            gR2.matrix.identity();
            gHead.matrix.copy(mHead);
            gR3.matrix.copy(mHead); //   R3 / R4 ride on the head plate
            gR4.matrix.copy(mHead);
            gShort.matrix.copy(mShort);
            gLong.matrix.copy(mLong);
            [gBody, gHead, gShort, gLong, gR1, gR2, gR3, gR4].forEach((g) => (g.matrixWorldNeedsUpdate = true));
          };

          /* ---------- placement on the page ---------- */
          const place = (narrow: boolean) => {
            let target: Box = RC.box; // Canva: comb tip → tail tip fills this box ("contain")
            if (narrow) {
              /* phones: its own band under the snake */
              const bandTop = NARROW_PAD * 2 + NARROW_ROW_H + NARROW_SNAKE_H;
              target = { x0: 28, y0: bandTop + 16, x1: NARROW_W - 28, y1: bandTop + NARROW_ROOSTER_H - 16 };
            }
            const s = Math.min(
              (target.x1 - target.x0) / (full.max.x - full.min.x),
              (target.y1 - target.y0) / (full.max.y - full.min.y)
            );
            const c = full.getCenter(new THREE.Vector3());
            henRoot.scale.setScalar(s);
            henRoot.position.set(
              (target.x0 + target.x1) / 2 - c.x * s,
              -(target.y0 + target.y1) / 2 - c.y * s,
              2 - full.max.z * s
            );
          };

          const dispose = () => {
            henGeos.forEach((g) => g.dispose());
            ownPaper?.dispose();
          };
          set(0, 0); // Canva pose, visible from the very first frame
          return { set, place, dispose };
        };

        const rooster = makeRooster();

        /* ---------- layout ---------- */
        let boxB: Box = CHAR_STICKS_BOX.bunch;
        let boxO: Box = CHAR_STICKS_BOX.open;
        let fitB = fitBox(boxB, CHAR_BOUNDS.bunch);
        let fitO = fitBox(boxO, CHAR_BOUNDS.open);
        const cB = { x: (CHAR_BOUNDS.bunch.x0 + CHAR_BOUNDS.bunch.x1) / 2, y: (CHAR_BOUNDS.bunch.y0 + CHAR_BOUNDS.bunch.y1) / 2 };
        const cO = { x: (CHAR_BOUNDS.open.x0 + CHAR_BOUNDS.open.x1) / 2, y: (CHAR_BOUNDS.open.y0 + CHAR_BOUNDS.open.y1) / 2 };

        const placeDragon = (dragon: DragonRig, box: Box, narrow: boolean, second: boolean) => {
          let target = box;
          if (narrow) {
            /* Mobile: stick-puppet row first, then both dragons stacked below it. */
            const top = NARROW_PAD + NARROW_ROW_H * 0.58;
            const rowH = 190;
            target = !second
              ? { x0: 28, y0: top, x1: NARROW_W - 28, y1: top + rowH }
              : { x0: 100, y0: top + rowH + 28, x1: NARROW_W - 100, y1: top + rowH + 28 + rowH * 0.72 };
          }
          const scale = Math.min(
            (target.x1 - target.x0) / Math.max(dragon.baseWidth, 0.0001),
            (target.y1 - target.y0) / Math.max(dragon.baseHeight, 0.0001)
          );
          dragon.root.scale.setScalar(scale);
          dragon.finalX = (target.x0 + target.x1) / 2;
          dragon.finalY = -(target.y0 + target.y1) / 2;
          dragon.root.position.set(dragon.finalX, dragon.finalY, second ? 3 : 4);
        };

        const layout = () => {
          const W = host.clientWidth || 1;
          const narrow = W < NARROW_BELOW;
          let dw = DESIGN_W;
          let yTop = CANVAS_TOP;
          let yBot = CANVAS_BOTTOM;
          if (narrow) {
            dw = NARROW_W;
            yTop = 0;
            yBot = NARROW_PAD * 2 + NARROW_ROW_H + NARROW_SNAKE_H + NARROW_ROOSTER_H;
            /* the stick puppets keep the same row as before; the snake and the rooster get their own bands underneath */
            boxB = { x0: NARROW_PAD, y0: NARROW_PAD, x1: NARROW_W - NARROW_PAD, y1: NARROW_PAD + NARROW_ROW_H };
            boxO = boxB;
            cv.style.setProperty("--pc-nh", String((yBot / dw) * 100));
          } else {
            boxB = CHAR_STICKS_BOX.bunch;
            boxO = CHAR_STICKS_BOX.open;
            cv.style.removeProperty("--pc-nh");
          }
          const H = host.clientHeight || 1;
          renderer.setSize(W, H, false);
          camera.left = 0;
          camera.right = dw;
          camera.top = -yTop;
          camera.bottom = -yBot;
          camera.updateProjectionMatrix();
          fitB = fitBox(boxB, CHAR_BOUNDS.bunch);
          fitO = fitBox(boxO, CHAR_BOUNDS.open);

          /* the wall and the light that throws the shadow up-left */
          const tx = dw / 2;
          const ty = -(yTop + yBot) / 2;
          const dd = CHAR_SHADOW.depth;
          wall.scale.set(dw * 3, (yBot - yTop) * 3, 1);
          wall.position.set(tx, ty, -dd);
          sun.target.position.set(tx, ty, 0);
          const pz = 1500;
          sun.position.set(tx - (CHAR_SHADOW.dx * pz) / dd, ty - (CHAR_SHADOW.dy * pz) / dd, pz);
          const half = Math.max(dw, yBot - yTop) * 0.8;
          const sc = sun.shadow.camera;
          sc.left = -half;
          sc.right = half;
          sc.top = half;
          sc.bottom = -half;
          sc.near = 100;
          sc.far = 3500;
          sc.updateProjectionMatrix();

          setPose(poseG, poseK);
          placeDragon(dragon1, DRAGON1_BOX, narrow, false);
          placeDragon(dragon2, DRAGON2_BOX, narrow, true);
          snake?.place(narrow);
          rooster?.place(narrow);
        };

        /* ---------- the stick-puppet pose ---------- */
        let poseG = reduce ? 1 : 0;
        let poseK: number[] = parts.map(() => (reduce ? 1 : 0));

        function setPose(g: number, k: number[]) {
          poseG = g;
          poseK = k;
          const s = lerp(fitB.k, fitO.k, g);
          holder.scale.setScalar(s);
          holder.position.set(lerp(fitB.cx, fitO.cx, g), -lerp(fitB.cy, fitO.cy, g), 0);
          gltf.scene.position.set(-lerp(cB.x, cO.x, g), -lerp(cB.y, cO.y, g), 0);
          parts.forEach((p: Part, i: number) => {
            const e = k[i] ?? g;
            p.mesh.position.lerpVectors(p.a, p.b, e);
            p.mesh.rotation.y = (p.deg * Math.PI * e) / 180;
          });
        }

        /* ---------- sequence: arrive → hold the bunch → open (dragon opens 2 s earlier and then loops with 1 s pauses,
                         snake starts with the puppets, the rooster starts just after the snake) ---------- */
        let phase: "idle" | "hold" | "move" | "done" = reduce ? "done" : "idle";
        let t0 = 0;
        let sequenceStart = 0;
        const total = CHAR_MOVE_MS + CHAR_STAGGER_MS * Math.max(PUPPET_ORDER.length - 1, 0);
        let onScreen = false;

        /* the dragons, the snake and the rooster are on screen from the first frame: dragon 2, the snake and the rooster
           wait in their Canva pose, dragon 1 waits folded */
        setScissor(dragon2, 1);
        setDragonPose(reduce ? 1 : 0);
        snake?.set(0, 0);
        rooster?.set(0, 0);

        const tick = (now: number) => {
          raf = requestAnimationFrame(tick);
          if (!onScreen) return;

          if (phase === "hold" && now - t0 >= CHAR_HOLD_MS) {
            phase = "move";
            t0 = now;
          }
          if (phase === "move") {
            const el = now - t0;
            const per = parts.map((part: Part) => {
              const animationIndex = getAnimationIndex(part.key);
              return ease(clamp((el - animationIndex * CHAR_STAGGER_MS) / CHAR_MOVE_MS, 0, 1));
            });
            setPose(ease(clamp(el / total, 0, 1)), per);
            if (el >= total) {
              phase = "done";
              setPose(1, parts.map(() => 1));
            }
          }

          if (!reduce && phase !== "idle") {
            /* puppets arrive at CHAR_HOLD_MS + total → the first opening starts DRAGON_ARRIVAL_MS before that,
               then the big dragon loops forever: open → 1 s pause → close → 1 s pause → open … */
            const dragonStartDelay = Math.max(0, CHAR_HOLD_MS + total - DRAGON_ARRIVAL_MS);
            const dragonElapsed = now - (sequenceStart + dragonStartDelay);
            setDragonPose(dragonLoopProgress(dragonElapsed));

            /* the snake starts to move startDelayMs after arrival (3 s = when the stick puppets start), then loops */
            if (snake) {
              const snakeElapsed = now - (sequenceStart + CHAR_SNAKE.startDelayMs);
              if (snakeElapsed <= 0) snake.set(0, 0);
              else snake.set(snakeElapsed, easeInOut(clamp(snakeElapsed / CHAR_SNAKE.rampMs, 0, 1)));
            }

            /* the rooster starts to nod a moment later, then loops forever */
            if (rooster) {
              const henElapsed = now - (sequenceStart + CHAR_ROOSTER.startDelayMs);
              if (henElapsed <= 0) rooster.set(0, 0);
              else rooster.set(henElapsed, easeInOut(clamp(henElapsed / CHAR_ROOSTER.rampMs, 0, 1)));
            }
          }
          renderer.render(scene, camera);
        };

        const resize = () => layout();
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        /* arrival: start the hold when the page is mostly visible; reset when it has fully left */
        const io = new IntersectionObserver(
          (entries: IntersectionObserverEntry[]) => {
            const e = entries[entries.length - 1];
            if (!e) return;
            onScreen = e.isIntersecting;
            if (reduce) return;
            if (!e.isIntersecting) {
              phase = "idle";
              sequenceStart = 0;
              setDragonPose(0);
              snake?.set(0, 0);
              rooster?.set(0, 0);
              setPose(0, parts.map(() => 0));
            } else if (e.intersectionRatio >= 0.55 && phase === "idle") {
              phase = "hold";
              t0 = performance.now();
              sequenceStart = t0;
              setDragonPose(0);
              snake?.set(0, 0);
              rooster?.set(0, 0);
            }
          },
          { threshold: [0, 0.01, 0.55] }
        );
        io.observe(outer);

        raf = requestAnimationFrame(tick);

        teardown = () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          ro.disconnect();
          parts.forEach((p: Part) => p.mesh.geometry.dispose());
          [dragon1, dragon2].forEach((d) =>
            d.model.traverse((o: ThreeNS.Object3D) => {
              const mesh = o as ThreeNS.Mesh;
              if (mesh.isMesh) mesh.geometry.dispose();
            })
          );
          snake?.dispose();
          rooster?.dispose();
          ownMats.forEach((m: ThreeNS.Material) => m.dispose());
          texCache.forEach((t) => t?.dispose());
          wall.geometry.dispose();
          (wall.material as ThreeNS.Material).dispose();
          sun.shadow.map?.dispose();
          renderer.dispose();
          dom.remove();
        };
        if (disposed) teardown();
      } catch (err) {
        console.error("[ProjectCharacters] could not start the 3D scene:", err instanceof Error ? err.message : err);
      }
    };

    const gate = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          gate.disconnect();
          boot();
        }
      },
      { rootMargin: `${START_MARGIN} 0px ${START_MARGIN} 0px` }
    );
    gate.observe(outer);

    return () => {
      disposed = true;
      gate.disconnect();
      cancelAnimationFrame(raf);
      teardown?.();
    };
  }, []);

  return (
    <section
      ref={outerRef}
      className="pd-page pc"
      aria-label={`${CHAR_TEXT.number} ${CHAR_TEXT.title}`}
      style={cssVars({
        "--pc-num": NUM_X,
        "--pc-title": TITLE_X,
        "--pc-head-y": HEAD_Y,
        "--pc-para-x": PARA_X,
        "--pc-para-y": PARA_Y,
        "--pc-cv-top": CANVAS_TOP,
        "--pc-cv-h": CANVAS_BOTTOM - CANVAS_TOP,
      })}
    >
      <div className="pc-stage">
        <HowItWorksNav active="interpret" />
        <h2 className="pc-head pc-r">
          <span className="pc-head-n">{CHAR_TEXT.number}</span>
          <span className="pc-head-t">{CHAR_TEXT.title}</span>
        </h2>
        <p className="pc-para pc-r">
          {CHAR_TEXT.paragraph.map((line: string, i: number) => (
            <span key={i} className="pc-line">
              {line}
              {i < CHAR_TEXT.paragraph.length - 1 ? " " : null}
            </span>
          ))}
        </p>
        <div ref={canvasRef} className="pc-canvas pc-r" role="img" aria-label={CHAR_TEXT.alt}>
          <div ref={hostRef} className="pc-host" />
        </div>
      </div>
      <noscript>
        <style>{`.pc-r{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.pc {
  --header-h: 96px;
  --cu: min(calc(100cqw / 1440), calc((100svh - var(--header-h)) / 804));
  --ax: calc((100cqw - 1440 * var(--cu)) / 2);
  --y0: calc(var(--header-h) - 96 * var(--cu));   /* artboard y → page y: y0 + y * cu (same grid as the Build page) */
  --ease: cubic-bezier(.22, 1, .36, 1);
  background: #fff;
}
.pc-stage { position: relative; height: var(--page-h); overflow: hidden; box-sizing: border-box; }

/* heading: "3." regular + "Pick your characters" semibold */
.pc-head {
  position: absolute; z-index: 2; margin: 0; display: flex; align-items: baseline; gap: calc(6 * var(--cu));
  left: calc(var(--ax) + var(--pc-num) * var(--cu));
  top: calc(var(--y0) + var(--pc-head-y) * var(--cu));
  font-size: max(15px, calc(20 * var(--cu))); line-height: calc(28 * var(--cu)); letter-spacing: 0; color: var(--ink); white-space: nowrap;
}
.pc-head-n { font-weight: 400; }
.pc-head-t { font-weight: 600; }

.pc-para {
  position: absolute; z-index: 2; margin: 0; pointer-events: none;
  left: calc(var(--ax) + var(--pc-para-x) * var(--cu));
  top: calc(var(--y0) + var(--pc-para-y) * var(--cu));
  font-size: max(12px, calc(16 * var(--cu))); line-height: calc(26 * var(--cu)); font-weight: 500; color: var(--ink);
}
.pc-line { display: block; white-space: nowrap; }

/* 3D canvas: full artboard width, behind the text */
.pc-canvas {
  position: absolute; z-index: 1; left: var(--ax); width: calc(1440 * var(--cu));
  top: calc(var(--y0) + var(--pc-cv-top) * var(--cu)); height: calc(var(--pc-cv-h) * var(--cu));
}
.pc-host { position: absolute; inset: 0; }

/* reveal */
.pc-r { opacity: 0; transform: translate3d(0, 14px, 0); }
.is-in .pc-r { opacity: 1; transform: none; transition: opacity .9s var(--ease), transform 1.1s var(--ease); }
.is-in .pc-para { transition-delay: 110ms; }
.is-in .pc-canvas { transition-delay: 250ms; }

/* phones: text on top, then the canvas */
@media (max-width: 820px) {
  .pc { --cu: 1px; --y0: 0px; }
  .pc-stage { height: auto; overflow: visible; padding: calc(var(--header-h) + 8px) 0 56px; }
  .pc-head, .pc-para, .pc-canvas { position: static; transform: none; }
  .pc-head { margin: 0 16px 16px; font-size: 18px; line-height: 28px; gap: 6px; }
  .pc-para { margin: 0 16px 20px; font-size: 14px; line-height: 22px; }
  .pc-line { display: inline; white-space: normal; }
  .pc-canvas { position: relative; left: 0; width: 100%; height: calc(var(--pc-nh, 84) * 1vw); min-height: 320px; }
}
@media (prefers-reduced-motion: reduce) {
  .pc-r { opacity: 1; transform: none; transition: none !important; }
}
`;