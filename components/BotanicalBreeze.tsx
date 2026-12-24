"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* All numbers are in px of the original 2388 × 1668 illustration.
   sway = [pivotX, pivotY, tipX, tipY, width, travel, seconds]
   The pivot stays still; movement grows (and lags) towards the tip. */
const SIDES = {
  left: {
    src: "/hero/botanical-left.webp",
    x: 0, w: 1240, h: 1540,
    sway: [
      [150, 110, 170, 575, 95, 14, 6.8], // wisteria, outer
      [455, 250, 480, 690, 95, 13, 7.6], // wisteria, inner
      [320, 0, 335, 125, 45, 5, 5.9],    // small top bloom
      [1012, 0, 1022, 230, 58, 11, 6.4], // purple wisteria
      [1085, 185, 995, 335, 40, 8, 5.3], // vine tail
      [125, 690, 70, 755, 50, 7, 4.9],   // tendril tip
      [135, 715, 242, 800, 45, 7, 5.6],  // lower tendril
      [420, 640, 290, 500, 75, 6, 6.1],  // fern frond
      [605, 535, 632, 648, 45, 7, 5.1],  // fern tip
      [690, 250, 712, 352, 40, 6, 5.7],  // leaf tip
    ],
    /* loose blossoms that drift down: [x0, y0, x1, y1] */
    petals: [
      [398, 751, 481, 793], [555, 755, 661, 882], [277, 775, 397, 830],
      [312, 824, 368, 924], [402, 830, 550, 971], [483, 1017, 558, 1105],
      [295, 1198, 378, 1240], [374, 1262, 507, 1388], [158, 1264, 278, 1319],
    ],
  },
  right: {
    src: "/hero/botanical-right.webp",
    x: 1470, w: 918, h: 690,
    sway: [
      [1550, 60, 1500, 255, 60, 7, 5.8],   // trailing vine
      [1685, 135, 1612, 322, 45, 10, 5.2], // bud tendril
      [1765, 415, 1748, 578, 90, 5, 6.6],  // monstera leaf
      [1845, 495, 2066, 548, 65, 4, 7.1],  // monstera leaf
      [1885, 550, 2030, 605, 50, 7, 5.5],  // monstera tip
      [2118, 190, 2112, 630, 75, 6, 8.2],  // heliconia
    ],
    petals: [] as number[][],
  },
};

/* TUNING */
const STRENGTH = 1; // 0 = still, 1 = designed breeze
const FALL = 150; // how far a blossom drifts
const CELL = 10; // mesh resolution

const VERT = `#version 300 es
in vec2 p;
uniform vec4 seg[10], cfg[10], view, rect;
uniform vec3 fall; // x, y, angle
uniform float t, strength, petal;
out vec2 uv;
void main() {
  vec2 q = petal > .5 ? mix(rect.xy, rect.zw, p) : p;
  uv = q;
  if (petal > .5) {
    vec2 c = (rect.xy + rect.zw) * .5, d = q - c;
    float s = sin(fall.z), k = cos(fall.z);
    q = c + mat2(k, s, -s, k) * d + fall.xy;
  } else {
    vec2 off = vec2(0);
    for (int i = 0; i < 10; i++) {
      if (cfg[i].y == 0.) continue;
      vec2 a = seg[i].xy, ab = seg[i].zw - a;
      float u = clamp(dot(uv - a, ab) / dot(ab, ab), 0., 1.15);
      float d = distance(uv, a + ab * u);
      float w = 1. - smoothstep(cfg[i].x * .55, cfg[i].x * 1.25, d);
      float T = t - u * .9, f = 6.2832 / cfg[i].z, ph = float(i) * 1.7;
      float wind = (.65 * sin(T * f + ph) + .25 * sin(T * f * 1.87 + ph * 2.3))
                 * (.7 + .3 * sin(T * .23 + ph * .4));
      off += normalize(vec2(-ab.y, ab.x)) * cfg[i].y * pow(u, 1.6) * w * wind;
    }
    q += off * strength;
  }
  vec2 n = (q - view.xy) / view.zw;
  gl_Position = vec4(n.x * 2. - 1., 1. - n.y * 2., 0, 1);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D art;
uniform vec4 view, holes[9];
uniform float petal, alpha;
out vec4 color;
void main() {
  if (petal < .5)
    for (int i = 0; i < 9; i++)
      if (all(greaterThan(uv, holes[i].xy)) && all(lessThan(uv, holes[i].zw))) discard;
  color = texture(art, (uv - view.xy) / view.zw) * alpha;
}`;

const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

function Plant({ side, clip }: { side: keyof typeof SIDES; clip?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl2");
    const S = SIDES[side];
    if (!canvas) return;
    if (!gl) {
      // no WebGL2: show the still illustration
      canvas.style.background = `url(${S.src}) 0 0 / 100% 100% no-repeat`;
      return;
    }

    const prog = gl.createProgram()!;
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, code]) => {
      const s = gl.createShader(type as number)!;
      gl.shaderSource(s, code as string);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const [uT, uStrength, uPetal, uAlpha, uRect, uFall] =
      ["t", "strength", "petal", "alpha", "rect", "fall"].map(U);

    const pad = (rows: number[][], n: number, pick: (r: number[]) => number[]) =>
      new Float32Array(Array.from({ length: n }, (_, i) => (rows[i] ? pick(rows[i]) : [0, 0, 0, 0])).flat());
    gl.uniform4fv(U("seg[0]"), pad(S.sway, 10, (r) => r.slice(0, 4)));
    gl.uniform4fv(U("cfg[0]"), pad(S.sway, 10, (r) => [...r.slice(4), 0]));
    gl.uniform4fv(U("holes[0]"), pad(S.petals, 9, (r) => r));
    gl.uniform4f(U("view"), S.x, 0, S.w, S.h);

    /* grid for the plant, followed by one unit quad for the blossoms */
    const pts: number[] = [];
    const quad = (x0: number, y0: number, x1: number, y1: number) =>
      pts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    for (let y = 0; y < S.h; y += CELL)
      for (let x = 0; x < S.w; x += CELL)
        quad(S.x + x, y, S.x + Math.min(x + CELL, S.w), Math.min(y + CELL, S.h));
    const gridCount = pts.length / 2;
    quad(0, 0, 1, 1);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0, t = 0, ready = false, visible = true, alive = true;

    const draw = () => {
      if (!ready) return;
      const still = reduce.matches;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, t);
      gl.uniform1f(uStrength, still ? 0 : STRENGTH);
      gl.uniform1f(uPetal, 0);
      gl.uniform1f(uAlpha, 1);
      gl.drawArrays(gl.TRIANGLES, 0, gridCount);
      gl.uniform1f(uPetal, 1);
      S.petals.forEach((r, i) => {
        /* p = .25 is the position in the original drawing */
        const p = still ? 0.25 : (t / (15 + ((i * 7) % 9)) + 0.25) % 1;
        const a = (p - 0.25) * Math.PI * 4;
        gl.uniform4f(uRect, r[0], r[1], r[2], r[3]);
        gl.uniform3f(uFall, Math.sin(a) * (i % 2 ? 18 : -22), (p - 0.25) * FALL, Math.sin(a * 0.75) * 0.22);
        gl.uniform1f(uAlpha, smooth(0, 0.15, p) * (1 - smooth(0.7, 1, p)));
        gl.drawArrays(gl.TRIANGLES, gridCount, 6);
      });
    };

    const tick = (now: number) => {
      t += Math.min((now - last) / 1000, 0.05);
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      draw();
      if (ready && visible && !reduce.matches) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
      play();
    };
    img.src = S.src;

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      play();
    });
    io.observe(canvas);
    reduce.addEventListener("change", play);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      reduce.removeEventListener("change", play);
    };
  }, [side]);

  const S = SIDES[side];
  return (
    <canvas
      ref={ref}
      className="absolute top-0 block"
      style={{
        clipPath: clip,
        width: `calc(var(--k) * ${S.w})`,
        height: `calc(var(--k) * ${S.h})`,
        [side]: `calc(var(--k) * ${side === "left" ? 16 : 38})`,
      }}
    />
  );
}

/* The middle purple vine (right of VINE_X) stays BEHIND the girl. Only its top
   strip sits over the navigation bar, together with all the other plants. */
const VINE_X = "calc(var(--k) * 900)";
const STRIP = "40px";
const OVER_NAV = `polygon(0 0, 100% 0, 100% ${STRIP}, ${VINE_X} ${STRIP}, ${VINE_X} 100%, 0 100%)`;
const BEHIND_GIRL = `polygon(${VINE_X} ${STRIP}, 100% ${STRIP}, 100% 100%, ${VINE_X} 100%)`;
const SIZE = "max(0.17px, calc(min(100vw, 177.8svh) * 0.000321))";

/* Decorative only: never takes pointer events or focus.
   The layer is attached to <body>, so no parent can trap it under the navigation bar. */
export default function BotanicalBreeze() {
  const anchor = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  /* keep the layer exactly over its section */
  useEffect(() => {
    const el = anchor.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect({ top: r.top + window.scrollY, left: r.left + window.scrollX, width: r.width, height: r.height });
    };
    const ro = new ResizeObserver(measure); // also fires once at the start
    ro.observe(el);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <>
      {/* starts at the green line: 64px desktop, 52px mobile */}
      <div
        ref={anchor}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(var(--header)-20px)] overflow-hidden"
        style={{ "--k": SIZE } as React.CSSProperties}
      >
        <Plant side="left" clip={BEHIND_GIRL} />
      </div>
      {rect &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none absolute overflow-hidden"
            style={{ ...rect, zIndex: 9999, "--k": SIZE } as React.CSSProperties}
          >
            <Plant side="left" clip={OVER_NAV} />
            <Plant side="right" />
          </div>,
          document.body,
        )}
    </>
  );
}