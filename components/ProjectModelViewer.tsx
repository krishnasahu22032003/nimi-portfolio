"use client";

/* components/ProjectModelViewer.tsx   (or src/components/ProjectModelViewer.tsx)
 *
 * The 3D MODEL viewer — opens from the "3D MODEL" text in FORM EXPLORATION.
 *
 *   LOOK     White page, the bench standing on a soft contact shadow. Oak seat, satin metal base.
 *   MOVE     Press and drag → orbit around it, like turning a real object. Scroll / pinch → zoom (limited).
 *            It turns slowly by itself until you touch it, then it is yours. Damped, so it glides.
 *   PHONES   (≤ 820px) The camera distance is worked out from the bench's real size and the screen's shape,
 *            so the whole bench is visible on opening and stays in frame while it turns.
 *   CLOSE    "CLOSE" (top right) · Esc. Focus returns to the "3D MODEL" text.
 *   GRID     The title and CLOSE sit on the same grid as the CONCEPT / FORM EXPLORATION titles.
 *
 * THIS VERSION — only the METAL changed (the wood is untouched, it was already right).
 *   Why the metal looked white: the .glb stores the two metals ("Burnished Platinum", "Satin Silver") with the
 *   glTF default metallicFactor = 1 (fully metal). MATERIAL_LOOK was forcing metalness 0 and a very light colour,
 *   so they rendered as flat white plastic. A metal has almost no diffuse colour of its own — what you see is the
 *   REFLECTION of the studio light — so they now get:
 *     • metalness 1 + a satin roughness (soft, brushed highlights, not a mirror)
 *     • a light-silver base colour (so it still matches the pale-grey base in her Rhino "Rendered" view)
 *     • their own reflection strength (`env`), stronger than the wood's, so the reflections are visible
 *       while the wood keeps exactly the same light as before.
 *   Everything you may want to touch is in LIGHT and MATERIAL_LOOK below.
 *
 * OLD LOOK Set USE_MODEL_MATERIALS = false → flat seat + black steel (WOOD_BODIES / WOOD / STEEL).
 *
 * glTF is already Y-up. The model is centred, put on the floor and scaled to a fixed size
 * (its real size in the file is tiny, ~16 cm → MODEL_SIZE units).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ------------------------------ TUNING ------------------------------ */
const USE_MODEL_MATERIALS: boolean = true; // true = the materials stored in the .glb · false = the two overrides below
const WOOD_BODIES = ["Body5"]; //                                    (override mode only) object names that are the seat
const WOOD = { color: "#9b6a43", roughness: 0.52, metalness: 0 }; //  (override mode only) pine
const STEEL = { color: "#1d1d1f", roughness: 0.42, metalness: 0.85 }; // (override mode only) black satin steel

/* ---- LIGHT — gentle and mostly overhead (unchanged: the wood is perfect) ---- */
const LIGHT = {
  key: 0.7, //   the one directional "sun" — raise for more contrast, lower for flatter
  hemi: 0.3, //  soft sky/ground fill
  env: 0.55, //  studio reflections on everything that is NOT in MATERIAL_LOOK with its own `env`. Needs three r163+
  shadow: 0.12, // darkness of the contact shadow on the white floor (0–1)
};
const KEY_POS = new THREE.Vector3(1, 10, 2); // where the sun sits: x right, y up, z towards you. Nearly overhead → shadow stays under the bench

/* ---- MATERIAL_LOOK — applied by material name from the .glb. "color" is MULTIPLIED with the base colour / texture.
 *      env = how strongly THIS material reflects the studio light (metals need more than wood).
 *      Want it more chrome-like → lower roughness / raise env.  Want it more matte → raise roughness / lower env.
 *      Want it lighter / darker → change color. */
const MATERIAL_LOOK: Record<string, { color?: string; roughness?: number; metalness?: number; env?: number }> = {
  Chestnut: { color: "#b9bbc0" }, //                                                          the seat — UNCHANGED
  "Satin Silver": { color: "#d6d7d8", metalness: 1, roughness: 0.4, env: 1.15 }, //             the rocker band — satin brushed silver
  "Burnished Platinum": { color: "#b3b7b6", metalness: 1, roughness: 0.3, env: 1.25 }, //       the two rim loops — a touch darker + glossier
};

const MODEL_SIZE = 4; //            longest side of the bench in scene units (camera is fitted to this)
const FOV = 30;
const START_DIR = new THREE.Vector3(0.95, 0.5, 1.25); // where the first view is taken from (right, above, front)
const AUTO_ROTATE_SPEED = 0.9; //   slow turn until the first touch (0 = off)
const ZOOM_MIN = 0.5; //            × the fitted distance
const ZOOM_MAX = 1.5;

/* PHONES only */
const PHONE_QUERY = "(max-width: 820px)";
const PHONE_SIDE_PAD = 16; //       px of white kept left and right of the bench (same as the title's margin)

const HEADER_H = 96; // px — same as the other sections

/* frees a material AND the textures it holds (the .glb's wood grain is a texture) */
function disposeMaterial(m: THREE.Material) {
  Object.values(m).forEach((v: unknown) => {
    if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose();
  });
  m.dispose();
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((o: THREE.Object3D) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach(disposeMaterial);
    else if (mat) disposeMaterial(mat);
  });
}

type Props = { src: string; label: string; alt: string; onClose: () => void };

export default function ProjectModelViewer({ src, label, alt, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [shown, setShown] = useState(false); //     overlay fade-in
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [touched, setTouched] = useState(false); // hint fades once the user has moved the model
  const [coarse, setCoarse] = useState(false);

  /* ---- page behind: no scrolling while open (scrollbar width is compensated so nothing shifts) ---- */
  useEffect(() => {
    const html = document.documentElement;
    const prev = { overflow: html.style.overflow, pr: html.style.paddingRight };
    const sb = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (sb > 0) html.style.paddingRight = `${sb}px`;

    const root = rootRef.current;
    const stop = (e: WheelEvent) => e.preventDefault();
    root?.addEventListener("wheel", stop, { passive: false });

    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const raf = requestAnimationFrame(() => setShown(true));
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      cancelAnimationFrame(raf);
      root?.removeEventListener("wheel", stop);
      html.style.overflow = prev.overflow;
      html.style.paddingRight = prev.pr;
    };
  }, []);

  /* ---- keyboard: Esc closes, Tab stays inside ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === "Tab") {
        e.preventDefault(); // the close button is the only control
        closeRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---- the 3D scene ---- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let disposed = false;
    let raf = 0;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia(PHONE_QUERY);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xffffff, 0);
    const canvas = renderer.domElement;
    canvas.className = "mv-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", alt);
    stage.appendChild(canvas);

    const scene = new THREE.Scene();

    /* image-based light: soft studio reflections (this is what a metal actually "looks like") */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = LIGHT.env; // three r163+

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    /* key light, casts the contact shadow */
    const key = new THREE.DirectionalLight(0xffffff, LIGHT.key);
    key.position.copy(KEY_POS);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.radius = 6;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xdddddd, LIGHT.hemi));

    /* the floor only shows the shadow — the page stays pure white */
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: LIGHT.shadow }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.75;
    controls.zoomSpeed = 0.6;
    controls.enablePan = false; //  orbit + zoom only, the bench always stays centred
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // never under the floor
    controls.autoRotate = !reduce && AUTO_ROTATE_SPEED > 0;
    controls.autoRotateSpeed = AUTO_ROTATE_SPEED;
    const onStart = () => {
      controls.autoRotate = false;
      canvas.classList.add("is-grabbing");
      setTouched(true);
    };
    const onEnd = () => canvas.classList.remove("is-grabbing");
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);

    /* bench height and the radius of the sphere around it (placeholders until the file has loaded) */
    let benchH = 0.9;
    let benchR = MODEL_SIZE * 0.55;

    /* fit the camera to the model */
    const frame = () => {
      let dist: number;
      let targetY: number;
      if (phone.matches) {
        /* the whole sphere must fit the narrower direction, so no angle of the turn can crop the bench */
        const halfV = (FOV * Math.PI) / 360;
        const usable = 1 - (2 * PHONE_SIDE_PAD) / Math.max(stage.clientWidth, 1);
        const halfH = Math.atan(Math.tan(halfV) * camera.aspect * usable);
        dist = benchR / Math.sin(Math.min(halfV, halfH));
        targetY = benchH / 2; // bench sits in the middle of the screen
      } else {
        const radius = Math.max(MODEL_SIZE / 2, benchH) * 1.05;
        dist = (radius / Math.sin((FOV * Math.PI) / 360)) * 0.78;
        targetY = benchH * 0.42;
      }
      controls.target.set(0, targetY, 0);
      camera.position.copy(START_DIR.clone().normalize().multiplyScalar(dist));
      if (phone.matches) camera.position.y += targetY;
      controls.minDistance = dist * ZOOM_MIN;
      controls.maxDistance = dist * ZOOM_MAX;
      controls.update();
    };
    frame();

    /* size */
    let lastW = 0;
    let lastPhone = false;
    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      /* small laptop / tablet windows: widen the view. Phones keep FOV and move the camera back instead. */
      camera.fov = !phone.matches && camera.aspect < 1 ? FOV / Math.max(camera.aspect, 0.5) ** 0.6 : FOV;
      camera.updateProjectionMatrix();
      /* refit only when the WIDTH changes, so the phone's toolbar sliding doesn't reset the user's view */
      if (w !== lastW && (phone.matches || lastPhone)) frame();
      lastW = w;
      lastPhone = phone.matches;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    /* load the .glb */
    let model: THREE.Group | null = null;
    const woodMat = new THREE.MeshStandardMaterial({ ...WOOD, side: THREE.DoubleSide });
    const steelMat = new THREE.MeshStandardMaterial({ ...STEEL, side: THREE.DoubleSide });
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    new GLTFLoader().load(
      src,
      (gltf) => {
        const obj = gltf.scene;
        if (disposed) {
          disposeObject(obj);
          return;
        }
        obj.traverse((o: THREE.Object3D) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const old = mesh.material as THREE.Material | THREE.Material[];
          const olds: THREE.Material[] = Array.isArray(old) ? old : [old];

          if (USE_MODEL_MATERIALS) {
            /* keep the .glb's own materials; thin shells show from both sides, wood grain stays sharp at grazing angles */
            olds.forEach((m: THREE.Material) => {
              const sm = m as THREE.MeshStandardMaterial;
              m.side = THREE.DoubleSide;
              if (sm.map) sm.map.anisotropy = maxAniso;
              sm.envMapIntensity = LIGHT.env; // older three versions read the reflection strength from here
              const look = MATERIAL_LOOK[m.name];
              if (look) {
                if (look.color) sm.color.set(look.color);
                if (look.roughness !== undefined) sm.roughness = look.roughness;
                if (look.metalness !== undefined) sm.metalness = look.metalness;
                if (look.env !== undefined) {
                  /* a material's own envMap is the only way to give ONE material a different reflection strength
                     (scene.environmentIntensity is global) — so the metals get their own, the wood keeps the scene's */
                  sm.envMap = envRT.texture;
                  sm.envMapIntensity = look.env;
                }
              }
              m.needsUpdate = true;
            });
          } else {
            const names = [mesh.name, mesh.parent?.name ?? ""];
            const isWood = WOOD_BODIES.some((n: string) => names.includes(n));
            olds.forEach(disposeMaterial);
            mesh.material = isWood ? woodMat : steelMat;
          }
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        });

        /* centre it, stand it on the floor, scale to MODEL_SIZE (glTF is already Y-up — no rotation needed) */
        const pivot = new THREE.Group();
        pivot.add(obj);
        pivot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(pivot);
        const size = box.getSize(new THREE.Vector3());
        const centre = box.getCenter(new THREE.Vector3());
        obj.position.set(-centre.x, -box.min.y, -centre.z);
        const scale = MODEL_SIZE / Math.max(size.x, size.y, size.z);
        pivot.scale.setScalar(scale);
        scene.add(pivot);
        model = pivot;

        benchH = size.y * scale;
        benchR = (size.length() * scale) / 2;
        frame();
        setStatus("ready");
      },
      undefined,
      () => {
        if (!disposed) setStatus("error");
      }
    );

    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
      controls.dispose();
      if (model) {
        scene.remove(model);
        disposeObject(model);
      }
      woodMat.dispose();
      steelMat.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [src, alt]);

  return createPortal(
    <div
      ref={rootRef}
      className={`mv${shown ? " is-open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      style={{ ["--header-h" as string]: `${HEADER_H}px` }}
    >
      <div className="mv-head">
        <h2 className="mv-title">{label}</h2>
        <button ref={closeRef} type="button" className="mv-close" onClick={() => onCloseRef.current()}>
          Close
        </button>
      </div>

      <div ref={stageRef} className="mv-stage" />

      <p className={`mv-status${status === "ready" ? " is-hidden" : ""}`} role="status" aria-live="polite">
        {status === "error" ? "The model could not be loaded." : "Loading model…"}
      </p>
      <p className={`mv-hint${status === "ready" && !touched ? " is-on" : ""}`} aria-hidden="true">
        {coarse ? "Drag to turn · Pinch to zoom" : "Drag to turn · Scroll to zoom"}
      </p>

      <style>{CSS}</style>
    </div>,
    document.body
  );
}

/* ------------------------------- CSS ------------------------------- */
const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Comico&display=swap");

.mv {
  --ease: cubic-bezier(.22, 1, .36, 1);
  --mute: #767676;
  /* same grid as CONCEPT / FORM EXPLORATION (see --cu there) */
  --cu: min(calc(100cqw / 1440), calc((100svh - var(--header-h)) / 804));
  --edge-l: calc((100cqw - 1440 * var(--cu)) / 2 + 231 * var(--cu));
  --edge-r: calc((100cqw - 1440 * var(--cu)) / 2 + 230 * var(--cu));

  position: fixed; inset: 0; z-index: 1000; container-type: inline-size;
  background: #fff; color: #000;
  opacity: 0; transition: opacity .5s var(--ease);
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
  font-family: "Familjen Grotesk", ui-sans-serif, system-ui, sans-serif;
  overscroll-behavior: contain;
}
.mv.is-open { opacity: 1; }

.mv-head {
  position: absolute; z-index: 3; left: var(--edge-l); right: var(--edge-r);
  top: calc(var(--header-h) - 4 * var(--cu)); height: calc(24 * var(--cu));
  display: flex; align-items: center; justify-content: space-between;
  pointer-events: none;
}
.mv-title { margin: 0; font-size: calc(18 * var(--cu)); line-height: calc(24 * var(--cu)); font-weight: 500; letter-spacing: 0; color: #000; white-space: nowrap; }

/* CLOSE — Comico 16, grey → black. The padding is a bigger hit area; the negative margin keeps the TEXT on the grid. */
.mv-close {
  pointer-events: auto; margin: 0 -12px 0 0; padding: 12px; border: 0; background: none; cursor: pointer; border-radius: 2px;
  font-family: "Comico", "Familjen Grotesk", ui-sans-serif, system-ui, sans-serif;
  font-size: 16px; line-height: 24px; font-weight: 400; font-synthesis: none; letter-spacing: .02em;
  text-transform: uppercase; color: var(--mute); transition: color .3s ease;
  -webkit-tap-highlight-color: transparent;
}
.mv-close:active { color: #000; }
.mv-close:focus-visible { color: #000; outline: 2px solid #000; outline-offset: -2px; }
@media (hover: hover) and (pointer: fine) { .mv-close:hover { color: #000; } }

/* the model fills the whole screen; the title / close / hint float above it */
.mv-stage { position: absolute; inset: 0; z-index: 1; }
.mv-canvas {
  display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; outline: none;
  opacity: 0; transition: opacity .9s var(--ease) .1s;
}
.mv-canvas.is-grabbing { cursor: grabbing; }
.mv.is-open .mv-canvas { opacity: 1; }

.mv-status, .mv-hint {
  position: absolute; z-index: 2; left: 0; right: 0; margin: 0; text-align: center; pointer-events: none;
  font-size: 14px; line-height: 24px; font-weight: 400; color: var(--mute);
  transition: opacity .6s var(--ease);
}
.mv-status { top: 50%; transform: translateY(-50%); }
.mv-status.is-hidden { opacity: 0; }
.mv-hint { bottom: 36px; opacity: 0; }
.mv-hint.is-on { opacity: 1; transition-delay: .8s; }

@media (max-width: 820px) {
  .mv { --edge-l: 16px; --edge-r: 16px; }
  .mv-head { top: 40px; height: 24px; }
  .mv-title { font-size: 16px; line-height: 24px; }
  .mv-hint { bottom: 24px; }
}
@media (prefers-reduced-motion: reduce) {
  .mv, .mv-canvas, .mv-status, .mv-hint { transition: none; }
}
`;