"use client";
/* components/Projectstatement.tsx — project three (Echo Pan), page 2.
 * Headline → 3D model enters from the left → 360° turn → close-ups → pull back to the front view (end).
 * Sound starts as the model enters; live waveform + play/pause + mute sit bottom-left.
 * Layout is measured from the 1440×900 design; --u is one design pixel.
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
const T_END = 21.4;
/* wood colour: 1 = as rendered, lower = duller / darker */
const WOOD_SATURATION = 0.8;
const WOOD_BRIGHTNESS = 0.7;
const LOOP_AUDIO = false; // true = repeat the recording while this page is on screen

const LINES = [
  <>An attempt to create a hybrid instrument by bringing together the multi-tonal character of</>,
  <>the <b>pan flute</b> and the expressive depth of the <b>bansuri</b>. The project explores how different</>,
  <>forms of construction and materials can come together to create one playable instrument.</>,
];
const BARS = 24; // bars in the live waveform

export default function ProjectStatement({ data }: { data: StatementData }) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [headUp, setHeadUp] = useState(false);
  const [done, setDone] = useState(false);
  const [entered, setEntered] = useState(false);
  const [inView, setInView] = useState(false);

  /* is this page on screen? (independent of the 3D loading) */
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.6), { threshold: [0, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!root || !canvas || !stage) return;

    let dead = false;
    let cleanup = () => {};
    const finishText = () => {
      setHeadUp(true);
      setDone(true);
      setEntered(true);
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

      /* mute the wood only; the steel is left as it is */
      [dark, light].forEach((m) => {
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            float woodGrey = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = mix(vec3(woodGrey), diffuseColor.rgb, ${WOOD_SATURATION.toFixed(3)}) * ${WOOD_BRIGHTNESS.toFixed(3)};`
          );
        };
        m.customProgramCacheKey = () => `wood-${WOOD_SATURATION}-${WOOD_BRIGHTNESS}`;
      });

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

      /* vertex cloud in normalised space, used to match the design bounds exactly */
      const cloud: import("three").Vector3[] = [];
      model.traverse((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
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
      const pixelsPerUnit = () => H / (2 * DIST * Math.tan((FOV * Math.PI) / 360));

      /* front view whose on-screen (perspective) bounds equal the design box */
      const homePose = (): Pose => {
        const r = root.getBoundingClientRect();
        const b = stage.getBoundingClientRect();
        const tx = b.left - r.left + b.width / 2 - W / 2;
        const ty = b.top - r.top + b.height / 2 - H / 2;
        const pose: Pose = { rx: 0.35, ry: 0, rz: 0, f: new THREE.Vector3(), s: b.width, x: tx, y: ty };
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.rx, pose.ry, pose.rz, "ZXY"));
        const turned = cloud.map((p) => p.clone().applyQuaternion(q));
        const ppu = pixelsPerUnit();
        for (let pass = 0; pass < 3; pass++) {
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
          for (const v of turned) {
            const k = DIST / (DIST - (v.z * pose.s) / ppu);
            const sx = (v.x * pose.s + pose.x) * k;
            const sy = (-v.y * pose.s + pose.y) * k;
            x0 = Math.min(x0, sx); x1 = Math.max(x1, sx);
            y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
          }
          pose.x += tx - (x0 + x1) / 2;
          pose.y += ty - (y0 + y1) / 2;
          pose.s *= b.width / (x1 - x0);
        }
        return pose;
      };

      const poses = () => {
        const shot = (f: import("three").Vector3, sw: number, sh: number, fw: number, fh: number, rx: number, ry: number): Pose => ({
          f, rx, ry, rz: 0, x: 0, y: H * 0.05, s: Math.min((fw * W) / sw, (fh * H) / sh),
        });
        const TURN = Math.PI * 2;
        const full = homePose();
        const start: Pose = { ...full, x: -W * 1.15, ry: -0.7, s: full.s * 0.85 };
        const turned: Pose = { ...full, ry: TURN };
        const holesA = shot(P(0.11, -0.41, 0.01), 0.24, 0.1, 0.75, 0.35, 0.85, TURN);
        const holesB = shot(P(0.19, -0.41, 0.01), 0.24, 0.1, 0.75, 0.35, 0.75, TURN);
        const joint = shot(P(0.385, -0.41, 0), 0.22, 0.1, 0.75, 0.35, 0.6, TURN - 0.15);
        const tubes = shot(P(0.482, -0.428, -0.05), 0.2, 0.28, 0.7, 0.55, 0.12, TURN + 0.3);
        const ends = shot(P(0.482, -0.428, 0.027), 0.2, 0.1, 0.65, 0.45, 1.05, TURN);

        /* [arrival time, pose]; a repeated pose is a pause (0.3–0.5 s) */
        const keys: [number, Pose][] = [
          [T_ENTER, start], [4.0, full], [4.3, full],
          [9.3, turned], [9.6, turned],
          [11.2, holesA], [13.2, holesB],
          [14.6, joint], [15.1, joint],
          [16.7, tubes], [17.2, tubes],
          [18.7, ends], [19.2, ends],
          [T_END, turned],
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
      let sentIn = false;

      const draw = () => {
        let i = 0;
        while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [t0, a] = keys[i];
        const [t1, b] = keys[i + 1];
        const u = Math.min(Math.max((t - t0) / (t1 - t0), 0), 1);
        /* sine ease: no long, near-still tails that read as extra pause */
        const e = t0 === T_ENTER ? 1 - Math.pow(1 - u, 3) : (1 - Math.cos(Math.PI * u)) / 2;
        const mix = (m: number, n: number) => m + (n - m) * e;
        const ppu = pixelsPerUnit();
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
        if (!sentIn && t >= T_ENTER) { sentIn = true; setEntered(true); }
        if (!sentUp && t >= T_HEAD_UP) { sentUp = true; setHeadUp(true); }
        if (!sentDone && t >= T_END - 0.6) { sentDone = true; setDone(true); }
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
      ro.observe(stage);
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
      <div ref={stageRef} className="pst-stage" />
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
      <SoundDock active={entered} inView={inView} />
      {!done && (
        <button type="button" className="pst-skip" onClick={() => skipRef.current()}>
          Skip animation
        </button>
      )}
      <style>{CSS}</style>
    </section>
  );
}

function SoundDock({ active, inView }: { active: boolean; inView: boolean }) {
  const dockRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const graph = useRef<{ ctx: AudioContext; analyser: AnalyserNode; linked: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false); // the visitor's choice, or the track ended
  const [blocked, setBlocked] = useState(false); // browser refused autoplay
  const [missing, setMissing] = useState(false);

  /* route the audio through an analyser, only once the browser lets the context run
     (connecting to a suspended context would silence the sound) */
  const link = () => {
    const a = audioRef.current;
    if (!a) return;
    if (!graph.current) {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      graph.current = { ctx, analyser, linked: false };
    }
    const g = graph.current;
    g.ctx.resume().then(() => {
      if (g.linked || g.ctx.state !== "running") return;
      g.ctx.createMediaElementSource(a).connect(g.analyser);
      g.analyser.connect(g.ctx.destination);
      g.linked = true;
    }).catch(() => {});
  };

  const play = () => {
    const a = audioRef.current;
    if (!a) return;
    link();
    a.play()
      .then(() => setBlocked(false))
      .catch((err: DOMException) => {
        if (err.name === "NotAllowedError") setBlocked(true);
        else if (err.name !== "AbortError") setMissing(true);
      });
  };

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.error) setMissing(true);
    return () => {
      /* close the context only if the element has really left the page */
      window.setTimeout(() => {
        if (!a.isConnected) graph.current?.ctx.close();
      });
    };
  }, []);

  /* start when the model enters; pause when this page is scrolled away */
  useEffect(() => {
    if (active && inView && !paused) play();
    else audioRef.current?.pause();
  }, [active, inView, paused]);

  /* autoplay refused → start on the visitor's first click, tap or key press */
  useEffect(() => {
    if (!blocked || !active || !inView || paused) return;
    const unlock = (e: Event) => {
      if (!dockRef.current?.contains(e.target as Node)) play();
    };
    const events = ["click", "touchend", "keydown"];
    events.forEach((n) => window.addEventListener(n, unlock));
    return () => events.forEach((n) => window.removeEventListener(n, unlock));
  }, [blocked, active, inView, paused]);

  /* the waveform follows the sound */
  useEffect(() => {
    const bars = barRefs.current;
    const rest = () => bars.forEach((el) => el && (el.style.transform = "scaleY(.08)"));
    if (!playing || muted) return rest();
    const data = new Uint8Array(128);
    let raf = 0;
    const tick = () => {
      const g = graph.current;
      if (g?.linked) {
        g.analyser.getByteFrequencyData(data);
        bars.forEach((el, i) => {
          if (el) el.style.transform = `scaleY(${Math.max(0.08, data[2 + i * 2] / 255)})`;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      rest();
    };
  }, [playing, muted]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      setPaused(true);
      a.pause();
    } else {
      setPaused(false);
      play(); // called inside the click, so the browser allows it
    }
  };

  const icon = { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

  return (
    <div ref={dockRef} className={`pst-dock${active ? " is-on" : ""}`} role="group" aria-label="Instrument sound">
      {(missing || blocked) && <p>{missing ? "Sound coming soon" : "Click anywhere for sound"}</p>}
      <div className="pst-row">
        <button type="button" onClick={toggle} disabled={missing} aria-label={playing ? "Pause sound" : "Play sound"}>
          <svg {...icon}>{playing ? <path d="M9 6v12M15 6v12" /> : <path d="M8 5.5l11 6.5-11 6.5z" />}</svg>
        </button>
        <div className="pst-wave" aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => (
            <i key={i} ref={(el) => { barRefs.current[i] = el; }} />
          ))}
        </div>
        <button type="button" onClick={() => setMuted((m) => !m)} disabled={missing} aria-label={muted ? "Unmute" : "Mute"}>
          <svg {...icon}>
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
          </svg>
        </button>
      </div>
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        preload="auto"
        loop={LOOP_AUDIO}
        muted={muted}
        onPlay={() => { setPlaying(true); setBlocked(false); }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPaused(true)}
        onError={() => setMissing(true)}
      />
    </div>
  );
}

const CSS = `
.pst-page {
  --u: min(1.3333px, calc(100cqw / 1440), calc(100svh / 900));
  --fs: max(14px, calc(var(--u) * 18));
  --lh: calc(var(--fs) * 1.4444);
  position: relative; min-height: var(--page-h); overflow: hidden; background: #fff;
  display: flex; flex-direction: column; align-items: center; padding: 154px 16px 56px;
}
.pst-title {
  position: absolute; z-index: 3; top: 50svh; left: 16px; right: 16px; margin: 0;
  transform: translateY(-50%); text-align: center; text-transform: uppercase;
  font-size: max(18px, calc(var(--u) * 24)); line-height: 1.25; font-weight: 600; color: var(--ink);
  transition: top 1.8s cubic-bezier(.65, 0, .25, 1);
}
.pst-page.is-up .pst-title { top: max(96px, calc(var(--u) * 105)); }
.pst-stage { flex: none; width: 92cqw; aspect-ratio: 983 / 266; pointer-events: none; }
.pst-canvas { position: absolute; z-index: 1; top: 0; left: 0; width: 100%; height: 100svh; min-height: 560px; opacity: 0; pointer-events: none; }
.pst-copy { position: relative; z-index: 2; max-width: 100%; margin: 32px 0 0; font-size: var(--fs); line-height: var(--lh); color: var(--ink); text-align: left; }
.pst-copy b { font-weight: 600; }
.pst-dock { position: absolute; z-index: 4; left: 24px; top: calc(100svh - 112px); opacity: 0; visibility: hidden; transform: translateY(8px); transition: opacity .8s ease, transform .8s ease, visibility 0s .8s; }
.pst-dock.is-on { opacity: 1; visibility: visible; transform: none; transition: opacity .8s ease, transform .8s ease; }
.pst-dock p { position: absolute; left: 0; bottom: calc(100% + 8px); margin: 0; font-size: 12px; line-height: 16px; white-space: nowrap; color: var(--grey); }
.pst-row { display: flex; align-items: center; gap: 8px; }
.pst-wave { width: 120px; height: 44px; display: flex; align-items: center; justify-content: space-between; }
.pst-wave i { width: 2px; height: 32px; border-radius: 1px; background: #6b6257; transform: scaleY(.08); }
.pst-dock button { width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: rgba(255,255,255,.92); color: #000; cursor: pointer; }
.pst-dock button:disabled { opacity: .3; cursor: default; }
.pst-skip { position: absolute; z-index: 4; right: 24px; top: calc(100svh - 68px); min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: rgba(255,255,255,.92); font: inherit; font-size: 12px; color: var(--grey); text-decoration: underline; cursor: pointer; }
.pst-dock button:focus-visible, .pst-skip:focus-visible { outline: 2px solid #000; outline-offset: 2px; }
.pst-fade { opacity: 0; visibility: hidden; transition: opacity .8s ease, visibility 0s .8s; }
.pst-page.is-done .pst-fade { opacity: 1; visibility: visible; transition: opacity .8s ease; }

/* desktop: absolute positions taken from the 1440×900 design */
@media (min-width: 821px) {
  .pst-stage { position: absolute; left: calc(50% - var(--u) * 493); top: calc(var(--u) * 291); width: calc(var(--u) * 983); height: calc(var(--u) * 266); }
  .pst-copy { position: absolute; margin: 0; top: calc(var(--u) * 631); left: 50%; transform: translateX(-50%); width: max-content; min-width: calc(var(--u) * 702); }
  .pst-copy span { display: block; white-space: nowrap; text-align-last: justify; }
}
@media (max-width: 820px) {
  .pst-dock { position: relative; left: 0; top: 0; align-self: flex-start; margin-top: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .pst-title, .pst-fade, .pst-dock { transition: none !important; }
}
`;