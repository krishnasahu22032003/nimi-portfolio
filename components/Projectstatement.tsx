"use client";
/* components/Projectstatement.tsx — project three (Echo Pan), page 2.
 * Headline → 3D model enters from the left → 360° turn → four close-ups → pull back → final layout.
 * Files needed in public/projects/echo-pan/ : echopan.glb, steel.jpg, dark-wood.jpg, light-wood.jpg, echo-pan.mp3
 */
import { useEffect, useRef, useState } from "react";

export type StatementData = { text: string };

const DIR = "/projects/echo-pan";
const AUDIO_SRC = `${DIR}/echo-pan.mp3`;
const FOV = 20;
const DIST = 6;

/* seconds */
const T_HEAD_UP = 2.0;
const T_ENTER = 1.4;
const T_END = 32.6;

const LINES = [
  <>An attempt to create a hybrid instrument by bringing together the</>,
  <>multi-tonal character of the <b>pan flute</b> and the expressive depth of</>,
  <>the <b>bansuri</b>. The project explores how different forms of</>,
  <>construction and materials can come together to create one</>,
  <>playable instrument.</>,
];
const BARS = [6, 10, 8, 16, 24, 14, 34, 20, 40, 18, 30, 12, 22, 16, 8, 10, 6];

export default function ProjectStatement({ data }: { data: StatementData }) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [headUp, setHeadUp] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const panel = panelRef.current;
    if (!root || !canvas || !panel) return;

    let dead = false;
    let cleanup = () => {};
    const finishText = () => {
      setHeadUp(true);
      setDone(true);
    };
    skipRef.current = finishText;

    (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (dead) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      const key = new THREE.DirectionalLight(0xffffff, 1.2);
      key.position.set(-3, 4, 5);
      scene.add(key);
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      camera.position.z = DIST;

      const loader = new THREE.TextureLoader();
      const tex = async (file: string, repeat: number) => {
        const t = await loader.loadAsync(`${DIR}/${file}`);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
        t.rotation = Math.PI / 2; // grain runs along the length of each tube
        t.repeat.set(repeat, repeat);
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return t;
      };
      const [steelT, darkT, lightT, gltf] = await Promise.all([
        tex("steel.jpg", 0.02),
        tex("dark-wood.jpg", 0.07),
        tex("light-wood.jpg", 0.07),
        new GLTFLoader().loadAsync(`${DIR}/echopan.glb`),
      ]);
      if (dead) return;

      const steel = new THREE.MeshStandardMaterial({ map: steelT, color: 0xffffff, metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide });
      const dark = new THREE.MeshStandardMaterial({ map: darkT, roughness: 0.55, side: THREE.DoubleSide });
      const light = new THREE.MeshStandardMaterial({ map: lightT, roughness: 0.55, side: THREE.DoubleSide });

      const model = gltf.scene;
      model.traverse((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh) return;
        const name = (m.material as import("three").Material).name;
        m.material = name.includes("Steel") ? steel : name.includes("Mahogany") ? dark : light;
      });
      model.rotation.x = -Math.PI / 2; // CAD is Z-up, the screen is Y-up
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const c = box.getCenter(new THREE.Vector3());
      const L = box.getSize(new THREE.Vector3()).x; // overall length → 1 unit

      /* vertex cloud in normalised space, used to centre the final composition exactly */
      const cloud: import("three").Vector3[] = [];
      model.traverse((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 3) {
          cloud.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).sub(c).divideScalar(L));
        }
      });

      const fit = new THREE.Group();
      fit.scale.setScalar(1 / L);
      fit.position.copy(c).multiplyScalar(-1 / L);
      fit.add(model);
      const pivot = new THREE.Group();
      pivot.add(fit);
      scene.add(pivot);

      /* a point in CAD coordinates → normalised space */
      const P = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y).sub(c).divideScalar(L);

      type Pose = { rx: number; ry: number; rz: number; s: number; f: import("three").Vector3; x: number; y: number };
      let W = 1;
      let H = 1;

      const poses = () => {
        const shot = (f: import("three").Vector3, sw: number, sh: number, fw: number, fh: number, rx: number, ry: number): Pose => ({
          f, rx, ry, rz: 0, x: 0, y: H * 0.05, s: Math.min((fw * W) / sw, (fh * H) / sh),
        });
        const TURN = Math.PI * 2;
        const full = shot(new THREE.Vector3(), 1, 0.5, 0.76, 0.55, 0.35, 0);
        const start: Pose = { ...full, x: -W * 1.15, ry: -0.7, s: full.s * 0.85 };
        const turned: Pose = { ...full, ry: TURN };
        const holesA = shot(P(0.11, -0.41, 0.01), 0.24, 0.1, 0.75, 0.35, 0.85, TURN);
        const holesB = shot(P(0.19, -0.41, 0.01), 0.24, 0.1, 0.75, 0.35, 0.75, TURN);
        const joint = shot(P(0.385, -0.41, 0), 0.22, 0.1, 0.75, 0.35, 0.6, TURN - 0.15);
        const tubes = shot(P(0.482, -0.428, -0.05), 0.2, 0.28, 0.7, 0.55, 0.12, TURN + 0.3);
        const ends = shot(P(0.482, -0.428, 0.027), 0.2, 0.1, 0.65, 0.45, 1.05, TURN);

        /* final: diagonal, centred inside the beige panel */
        const r = root.getBoundingClientRect();
        const b = panel.getBoundingClientRect();
        const rot = { rx: 0.7, ry: TURN - 0.2, rz: 0.88 };
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot.rx, rot.ry, rot.rz, "ZXY"));
        const bb = new THREE.Box3();
        const v = new THREE.Vector3();
        cloud.forEach((p) => bb.expandByPoint(v.copy(p).applyQuaternion(q)));
        const size = bb.getSize(new THREE.Vector3());
        const final: Pose = {
          ...rot,
          f: bb.getCenter(new THREE.Vector3()).applyQuaternion(q.clone().invert()),
          s: Math.min((b.width * 0.86) / size.x, (b.height * 0.88) / size.y),
          x: b.left - r.left + b.width / 2 - W / 2,
          y: b.top - r.top + b.height / 2 - H / 2,
        };

        const keys: [number, Pose][] = [
          [T_ENTER, start], [4.4, full], [5, full], [12, turned], [12.6, turned],
          [14.4, holesA], [16.8, holesB], [18.6, joint], [20, joint],
          [22, tubes], [24, tubes], [26, ends], [28, ends],
          [30.4, turned], [30.8, turned], [T_END, final],
        ];
        return keys;
      };

      let keys: [number, Pose][] = [];
      let t = 0;
      let visible = false;
      let last = performance.now();
      let raf = 0;
      let sentUp = false;
      let sentDone = false;

      const draw = () => {
        let i = 0;
        while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [t0, a] = keys[i];
        const [t1, b] = keys[i + 1];
        const u = Math.min(Math.max((t - t0) / (t1 - t0), 0), 1);
        const e = t0 === T_ENTER ? 1 - Math.pow(1 - u, 4) : u * u * u * (u * (u * 6 - 15) + 10);
        const mix = (m: number, n: number) => m + (n - m) * e;
        const ppu = H / (2 * DIST * Math.tan((FOV * Math.PI) / 360));
        const s = (a.s * Math.pow(b.s / a.s, e)) / ppu;
        pivot.rotation.set(mix(a.rx, b.rx), mix(a.ry, b.ry), mix(a.rz, b.rz), "ZXY");
        pivot.scale.setScalar(s);
        const focus = a.f.clone().lerp(b.f, e).multiplyScalar(s).applyQuaternion(pivot.quaternion);
        pivot.position.set(mix(a.x, b.x) / ppu, -mix(a.y, b.y) / ppu, 0).sub(focus);
        canvas.style.opacity = String(Math.min(Math.max((t - T_ENTER) / 1.2, 0), 1));
        renderer.render(scene, camera);
      };

      const loop = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (visible) t = Math.min(t + dt, T_END);
        draw();
        if (!sentUp && t >= T_HEAD_UP) { sentUp = true; setHeadUp(true); }
        if (!sentDone && t >= T_END - 1.2) { sentDone = true; setDone(true); }
        raf = visible && t < T_END ? requestAnimationFrame(loop) : 0;
      };
      const wake = () => {
        if (raf) return;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      };

      const resize = () => {
        W = canvas.clientWidth;
        H = canvas.clientHeight;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        keys = poses();
        draw();
      };

      skipRef.current = () => {
        t = T_END;
        finishText();
        draw();
      };

      resize();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) skipRef.current();

      const ro = new ResizeObserver(resize);
      ro.observe(root);
      ro.observe(panel);
      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.intersectionRatio >= 0.6;
          if (visible) wake();
        },
        { threshold: [0, 0.6] }
      );
      io.observe(canvas);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        [steel, dark, light].forEach((m) => m.dispose());
        [steelT, darkT, lightT, env].forEach((x) => x.dispose());
        model.traverse((o) => (o as import("three").Mesh).geometry?.dispose());
        pmrem.dispose();
        renderer.dispose();
      };
    })().catch((err) => {
      console.error("Echo Pan 3D failed to load:", err);
      finishText();
    });

    return () => {
      dead = true;
      cleanup();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className={`pd-page pst-page${headUp ? " is-up" : ""}${done ? " is-done" : ""}`}
      aria-label="Echo Pan — question"
    >
      <h2 className="pst-title">{data.text}</h2>
      <div ref={panelRef} className="pst-panel pst-fade" />
      <canvas
        ref={canvasRef}
        className="pst-canvas"
        role="img"
        aria-label="3D model of Echo Pan: a steel bansuri joined to five wooden pan-flute tubes"
      />
      <p className="pst-copy pst-fade">
        {LINES.map((line, i) => (
          <span key={i}>{line} </span>
        ))}
      </p>
      <Player />
      {!done && (
        <button type="button" className="pst-skip" onClick={() => skipRef.current()}>
          Skip animation
        </button>
      )}
      <style>{CSS}</style>
    </section>
  );
}

function Player() {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    if (a.error) setMissing(true);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) a.pause();
    });
    io.observe(a.parentElement as Element);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setMissing(true));
    else a.pause();
  };

  return (
    <div className="pst-player pst-fade">
      <p>{missing ? "Sound coming soon" : "Listen to the instrument play"}</p>
      <div className="pst-row">
        <div className="pst-wave" aria-hidden="true">
          {BARS.map((h, i) => (
            <i key={i} style={{ height: h, opacity: i / BARS.length < progress ? 1 : 0.3 }} />
          ))}
        </div>
        <button type="button" onClick={toggle} disabled={missing} aria-label={playing ? "Pause" : progress >= 1 ? "Replay" : "Play"}>
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            {playing ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M10 9v6M14 9v6" />
              </>
            ) : (
              <>
                <path d="M12 3.5a8.5 8.5 0 1 1-7.4 4.3M4 3.5v4.6h4.6" />
                <path d="M10 8.8l5 3.2-5 3.2z" fill="currentColor" />
              </>
            )}
          </svg>
        </button>
      </div>
      <audio
        ref={ref}
        src={AUDIO_SRC}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setProgress(1)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onError={() => setMissing(true)}
      />
    </div>
  );
}

const CSS = `
.pst-page {
  --panel: max(240px, min(33cqw, calc(100svh - 440px)));
  min-height: var(--page-h); overflow: hidden; background: #fff;
  display: flex; flex-direction: column; align-items: center; padding: 154px 16px 56px;
}
.pst-title {
  position: absolute; z-index: 3; top: 50svh; left: 16px; right: 16px; margin: 0;
  transform: translateY(-50%); text-align: center; text-transform: uppercase;
  font-size: 22px; line-height: 30px; font-weight: 600; color: var(--ink);
  transition: top 1.8s cubic-bezier(.65, 0, .25, 1);
}
.pst-page.is-up .pst-title { top: 119px; }
.pst-panel { width: var(--panel); height: var(--panel); background: #efe9df; }
.pst-canvas { position: absolute; z-index: 1; top: 0; left: 0; width: 100%; height: 100svh; min-height: 560px; opacity: 0; pointer-events: none; }
.pst-copy { position: relative; z-index: 2; width: max-content; max-width: 100%; margin: 24px 0 0; font-size: 14px; line-height: 22px; text-align: justify; }
.pst-copy b { font-weight: 600; }
.pst-player { position: relative; z-index: 2; margin-top: 24px; }
.pst-player p { margin: 0 0 8px; font-size: 14px; line-height: 22px; color: var(--grey); }
.pst-row { display: flex; align-items: center; gap: 24px; }
.pst-wave { width: 144px; height: 64px; background: #efe9df; display: flex; align-items: center; justify-content: center; gap: 4px; }
.pst-wave i { width: 2px; background: #6b6257; border-radius: 1px; }
.pst-player button { width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border: 0; background: none; color: var(--ink); cursor: pointer; border-radius: 50%; }
.pst-player button:disabled { opacity: .3; cursor: default; }
.pst-skip { position: absolute; z-index: 4; right: 24px; top: calc(100svh - 56px); padding: 8px 0; border: 0; background: none; font: inherit; font-size: 12px; color: var(--grey); text-decoration: underline; cursor: pointer; }
.pst-player button:focus-visible, .pst-skip:focus-visible { outline: 2px solid #000; outline-offset: 2px; }
.pst-fade { opacity: 0; visibility: hidden; transition: opacity 1.2s ease, visibility 0s 1.2s; }
.pst-page.is-done .pst-fade { opacity: 1; visibility: visible; transition: opacity 1.2s ease; }

@media (min-width: 821px) {
  .pst-copy { text-align: left; }
  .pst-copy span { display: block; text-align-last: justify; white-space: nowrap; }
  .pst-copy span:last-child { text-align-last: left; }
  .pst-player { position: absolute; margin: 0; left: calc(50% + var(--panel) / 2 + 24px); top: calc(154px + var(--panel) - 94px); }
}
@media (max-width: 820px) {
  .pst-page { --panel: min(80vw, 42svh); }
  .pst-title { font-size: 18px; line-height: 26px; }
}
@media (prefers-reduced-motion: reduce) {
  .pst-title, .pst-fade { transition: none !important; }
}
`;