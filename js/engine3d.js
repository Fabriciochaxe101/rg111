"use strict";
// ===== ENGINE 3D TOON MULTI-ESPORTE (WebGL puro, baseado no Kit 3D "Regra do Dia") =====
// Suporta Futebol, Basquete e Volei com orbita interativa, contornos toon, sombras e HUD 2D projetado.

(function (global) {
  const I = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  };

  class X {
    constructor(m) {
      this.m = m || I();
    }
    c() {
      return new X(this.m.slice());
    }
    t(x, y, z) {
      const a = I();
      a[12] = x;
      a[13] = y;
      a[14] = z;
      this.m = mul(this.m, a);
      return this;
    }
    s(x, y, z) {
      const a = I();
      a[0] = x;
      a[5] = y === undefined ? x : y;
      a[10] = z === undefined ? x : z;
      this.m = mul(this.m, a);
      return this;
    }
    rx(r) {
      const a = I(),
        c = Math.cos(r),
        s = Math.sin(r);
      a[5] = c;
      a[6] = s;
      a[9] = -s;
      a[10] = c;
      this.m = mul(this.m, a);
      return this;
    }
    ry(r) {
      const a = I(),
        c = Math.cos(r),
        s = Math.sin(r);
      a[0] = c;
      a[2] = -s;
      a[8] = s;
      a[10] = c;
      this.m = mul(this.m, a);
      return this;
    }
    rz(r) {
      const a = I(),
        c = Math.cos(r),
        s = Math.sin(r);
      a[0] = c;
      a[1] = s;
      a[4] = -s;
      a[5] = c;
      this.m = mul(this.m, a);
      return this;
    }
  }

  function persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2),
      o = new Float32Array(16);
    o[0] = t / asp;
    o[5] = t;
    o[10] = (f + n) / (n - f);
    o[11] = -1;
    o[14] = (2 * f * n) / (n - f);
    return o;
  }

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const nrm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

  function lookAt(e, t) {
    const z = nrm(sub(e, t)),
      x = nrm(cross([0, 1, 0], z)),
      y = cross(z, x);
    const o = new Float32Array(16);
    o[0] = x[0];
    o[1] = y[0];
    o[2] = z[0];
    o[4] = x[1];
    o[5] = y[1];
    o[6] = z[1];
    o[8] = x[2];
    o[9] = y[2];
    o[10] = z[2];
    o[12] = -dot(x, e);
    o[13] = -dot(y, e);
    o[14] = -dot(z, e);
    o[15] = 1;
    return o;
  }

  function nmat(m) {
    const a = m[0],
      b = m[1],
      c = m[2],
      d = m[4],
      e = m[5],
      f = m[6],
      g = m[8],
      h = m[9],
      i = m[10];
    const A = e * i - f * h,
      B = -(d * i - f * g),
      C = d * h - e * g,
      D = -(b * i - c * h),
      E = a * i - c * g,
      F = -(a * h - b * g),
      G = b * f - c * e,
      Hh = -(a * f - c * d),
      J = a * e - b * d;
    const det = a * A + d * D + g * G || 1;
    return [A / det, B / det, C / det, D / det, E / det, F / det, G / det, Hh / det, J / det];
  }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sst = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const eio = (x) => {
    x = clamp(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const eob = (x) => {
    x = clamp(x);
    const c1 = 1.9,
      c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  const hx = (s) => [
    parseInt(s.slice(1, 3), 16) / 255,
    parseInt(s.slice(3, 5), 16) / 255,
    parseInt(s.slice(5, 7), 16) / 255,
  ];

  // ---------- Shaders
  const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec3 aO;attribute vec3 aC;
uniform mat4 uVP;uniform mat4 uM;uniform mat3 uNM;uniform float uOut;uniform vec3 uCam;uniform float uBob;uniform float uT;
varying vec3 vN;varying vec3 vC;varying vec3 vW;
void main(){vec4 w=uM*vec4(aP,1.0);vec3 n=normalize(uNM*aN);
 if(uBob>0.0){w.y+=abs(sin(uT*6.5+aO.x))*uBob*aO.y;}
 if(uOut>0.0){vec3 on=normalize(uNM*aO);w.xyz+=on*uOut*length(w.xyz-uCam)*0.0032;}
 vN=n;vC=aC;vW=w.xyz;gl_Position=uVP*w;}`;

  const FS = `precision highp float;varying vec3 vN;varying vec3 vC;varying vec3 vW;
uniform vec3 uCol;uniform float uA;uniform float uMode;uniform float uUnlit;uniform vec3 uTint;uniform float uTA;
uniform vec3 uCam;uniform vec3 uLight;uniform vec3 uFog;uniform vec2 uFogR;
void main(){if(uMode>0.5){gl_FragColor=vec4(0.05,0.05,0.09,1.0);return;}
 vec3 col=uCol*vC;vec3 n=normalize(vN);float d=dot(n,uLight);
 float s=d>0.6?1.1:(d>0.1?0.92:0.74);
 vec3 c=uUnlit>0.5?col:col*s;c=mix(c,uTint,uTA);
 float f=clamp((length(vW-uCam)-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);c=mix(c,uFog,f);
 gl_FragColor=vec4(c,uA);}`;

  const SVS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.9999,1.0);}`;
  const SFS = `precision mediump float;varying vec2 v;uniform float uT;uniform float uIndoor;
float blob(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return smoothstep(1.0,0.2,dot(d,d));}
void main(){
 if(uIndoor>0.5){
   vec3 top=vec3(.04,.07,.15),hor=vec3(.12,.18,.30);
   vec3 c=mix(hor,top,pow(v.y,.8));
   float beam=smoothstep(.35,0.,abs(v.x-.25))*.12 + smoothstep(.35,0.,abs(v.x-.75))*.12;
   c+=vec3(.35,.55,.95)*beam*v.y;
   gl_FragColor=vec4(c,1.);
   return;
 }
 vec3 top=vec3(.13,.5,.92),hor=vec3(.78,.9,1.);vec3 c=mix(hor,top,pow(v.y,.75));
 float sd=distance(v,vec2(.82,.8));c+=vec3(1.,.92,.6)*smoothstep(.25,0.,sd)*.45;
 float x=fract(v.x+uT*.004);
 float cl=blob(vec2(x,v.y),vec2(.25,.62),vec2(.22,.05))+blob(vec2(x,v.y),vec2(.62,.78),vec2(.26,.06))+blob(vec2(x,v.y),vec2(.9,.55),vec2(.18,.04));
 c=mix(c,vec3(1.),clamp(cl,0.,1.)*.85);gl_FragColor=vec4(c,1.);}`;

  // ---------- Primitives generator
  function mkPrim(f) {
    const d = [];
    f((p, n, o, c) =>
      d.push(
        p[0],
        p[1],
        p[2],
        n[0],
        n[1],
        n[2],
        o[0],
        o[1],
        o[2],
        c ? c[0] : 1,
        c ? c[1] : 1,
        c ? c[2] : 1
      )
    );
    return new Float32Array(d);
  }

  function sphF(seg, rings, cf) {
    return mkPrim((v) => {
      const pt = (i, j) => {
        const th = (Math.PI * i) / rings,
          ph = (2 * Math.PI * j) / seg;
        return [
          Math.sin(th) * Math.cos(ph),
          Math.cos(th),
          Math.sin(th) * Math.sin(ph),
        ];
      };
      for (let i = 0; i < rings; i++) {
        for (let j = 0; j < seg; j++) {
          const a = pt(i, j),
            b = pt(i, j + 1),
            c = pt(i + 1, j),
            d = pt(i + 1, j + 1);
          for (const p of [a, b, c, b, d, c]) v(p, p, p, cf ? cf(p) : null);
        }
      }
    });
  }

  function cylF(rt, seg) {
    return mkPrim((v) => {
      const rp = (j, y, r) => {
        const ph = (2 * Math.PI * j) / seg;
        return [Math.cos(ph) * r, y, Math.sin(ph) * r];
      };
      const sn = (j) => {
        const ph = (2 * Math.PI * j) / seg;
        return [Math.cos(ph), 0, Math.sin(ph)];
      };
      for (let j = 0; j < seg; j++) {
        const b0 = rp(j, -0.5, 1),
          b1 = rp(j + 1, -0.5, 1),
          t0 = rp(j, 0.5, rt),
          t1 = rp(j + 1, 0.5, rt);
        v(b0, sn(j), sn(j));
        v(t0, sn(j), sn(j));
        v(b1, sn(j + 1), sn(j + 1));
        v(b1, sn(j + 1), sn(j + 1));
        v(t0, sn(j), sn(j));
        v(t1, sn(j + 1), sn(j + 1));
        const c = [0, 0.5, 0],
          ot = [0, 1, 0],
          ob = [0, -1, 0];
        v(c, ot, ot);
        v(t1, ot, nrm([t1[0] * 0.8, 1, t1[2] * 0.8]));
        v(t0, ot, nrm([t0[0] * 0.8, 1, t0[2] * 0.8]));
        const cb = [0, -0.5, 0];
        v(cb, ob, ob);
        v(b0, ob, nrm([b0[0] * 0.8, -1, b0[2] * 0.8]));
        v(b1, ob, nrm([b1[0] * 0.8, -1, b1[2] * 0.8]));
      }
    });
  }

  const ICO = (() => {
    const t = (1 + Math.sqrt(5)) / 2;
    const a = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ];
    return a.map(nrm);
  })();

  const P = {};
  P.box = mkPrim((v) => {
    for (let a = 0; a < 3; a++) {
      for (const sg of [1, -1]) {
        const u = (a + 1) % 3,
          w = (a + 2) % 3;
        const n = [0, 0, 0];
        n[a] = sg;
        const q = (i, j) => {
          const p = [0, 0, 0];
          p[a] = 0.5 * sg;
          p[u] = i * 0.5;
          p[w] = j * 0.5;
          return p;
        };
        const c0 = q(-1, -1),
          c1 = q(1, -1),
          c2 = q(1, 1),
          c3 = q(-1, 1);
        const tri = sg > 0 ? [c0, c1, c2, c0, c2, c3] : [c0, c2, c1, c0, c3, c2];
        for (const p of tri) v(p, n, nrm(p));
      }
    }
  });
  P.sph = sphF(18, 12);
  P.ball = sphF(36, 24, (p) => {
    let m = 0;
    for (const q of ICO) m = Math.max(m, dot(p, q));
    return m > 0.905 ? [0.08, 0.08, 0.1] : [1, 1, 1];
  });
  P.bball = sphF(32, 22, (p) => {
    const seam =
      Math.abs(p[1]) < 0.07 ||
      Math.abs(p[0]) < 0.06 ||
      Math.abs(Math.abs(p[2]) - 0.55 * Math.cos(p[0] * 1.4)) < 0.065;
    return seam ? [0.09, 0.07, 0.07] : [0.96, 0.45, 0.09];
  });
  P.vball = sphF(32, 22, (p) => {
    const band = Math.sin(p[0] * 3.1 + p[1] * 2.2);
    if (Math.abs(band) < 0.06 || Math.abs(p[2]) < 0.05) return [0.1, 0.12, 0.18];
    if (band > 0.35) return [0.98, 0.82, 0.12];
    if (band < -0.35) return [0.12, 0.42, 0.88];
    return [0.96, 0.97, 0.99];
  });
  P.cyl = cylF(1, 18);
  P.cone = cylF(0.0001, 18);
  P.cyl6 = cylF(1, 10);
  P.pl = mkPrim((v) => {
    const n = [0, 1, 0];
    const p0 = [-0.5, 0, -0.5],
      p1 = [-0.5, 0, 0.5],
      p2 = [0.5, 0, 0.5],
      p3 = [0.5, 0, -0.5];
    for (const p of [p0, p1, p3, p1, p2, p3]) v(p, n, n);
  });
  P.tor = mkPrim((v) => {
    const Rr = 1,
      r = 0.07,
      S = 40,
      T = 8;
    const pt = (i, j) => {
      const ph = (2 * Math.PI * i) / S,
        th = (2 * Math.PI * j) / T;
      return {
        p: [(Rr + r * Math.cos(th)) * Math.cos(ph), r * Math.sin(th), (Rr + r * Math.cos(th)) * Math.sin(ph)],
        n: [Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)],
      };
    };
    for (let i = 0; i < S; i++) {
      for (let j = 0; j < T; j++) {
        const a = pt(i, j),
          b = pt(i + 1, j),
          c = pt(i, j + 1),
          d = pt(i + 1, j + 1);
        for (const q of [a, c, b, b, c, d]) v(q.p, q.n, q.n);
      }
    }
  });

  const SKIN = ["#f1c27d", "#c68642", "#8d5524", "#ffdbac", "#e0ac69"].map(hx);
  const TEAM = {
    Y: { j: hx("#ffd21f"), s: hx("#0b57d0"), k: hx("#ffd21f") },
    B: { j: hx("#e63946"), s: hx("#fafafa"), k: hx("#e63946") },
    K: { j: hx("#8b5cf6"), s: hx("#1f2937"), k: hx("#8b5cf6") },
    GK: { j: hx("#ff7b00"), s: hx("#1f2937"), k: hx("#ff7b00") },
    REF: { j: hx("#161616"), s: hx("#161616"), k: hx("#161616") },
    AR: { j: hx("#c7f000"), s: hx("#161616"), k: hx("#161616") },
    B1: { j: hx("#2563eb"), s: hx("#1e3a8a"), k: hx("#ffffff") },
    B2: { j: hx("#dc2626"), s: hx("#18181b"), k: hx("#18181b") },
    V1: { j: hx("#ffd21f"), s: hx("#1d4ed8"), k: hx("#ffffff") },
    V2: { j: hx("#ef4444"), s: hx("#111827"), k: hx("#ffffff") },
    LIB: { j: hx("#06b6d4"), s: hx("#0f172a"), k: hx("#06b6d4") },
  };
  const DK = [0.06, 0.06, 0.1],
    WH = [1, 1, 1];
  const FONT = '"Poppins", "Inter", "DejaVu Sans", sans-serif';

  class MB {
    constructor(gl) {
      this.gl = gl;
      this.d = [];
    }
    add(prim, m, col, ph, wt) {
      const nm = nmat(m),
        n = prim.length / 12,
        d = this.d;
      for (let i = 0; i < n; i++) {
        const k = i * 12,
          x = prim[k],
          y = prim[k + 1],
          z = prim[k + 2],
          nx = prim[k + 3],
          ny = prim[k + 4],
          nz = prim[k + 5];
        d.push(
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[1] * x + m[5] * y + m[9] * z + m[13],
          m[2] * x + m[6] * y + m[10] * z + m[14],
          nm[0] * nx + nm[3] * ny + nm[6] * nz,
          nm[1] * nx + nm[4] * ny + nm[7] * nz,
          nm[2] * nx + nm[5] * ny + nm[8] * nz,
          ph === undefined ? 0 : ph,
          wt || 0,
          0,
          col[0] * prim[k + 9],
          col[1] * prim[k + 10],
          col[2] * prim[k + 11]
        );
      }
    }
    geo() {
      const gl = this.gl;
      const arr = new Float32Array(this.d);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return { b, n: arr.length / 12 };
    }
  }

  class ToonEngine3D {
    constructor(glCanvas, outCanvas) {
      this.glc = glCanvas;
      this.out = outCanvas;
      this.g2 = outCanvas.getContext("2d");
      this.gl = glCanvas.getContext("webgl", {
        antialias: true,
        preserveDrawingBuffer: true,
        alpha: false,
      });
      if (!this.gl) throw new Error("WebGL indisponivel neste navegador");

      this.W = glCanvas.width;
      this.H = glCanvas.height;
      this.IDM = new X().m;
      this.VP = I();
      this.CAMP = [0, 0, 0];
      this.TT = 0;
      this.TQ = [];
      this.venues = {};
      this.currentSport = "football";
      this.seed = 7;

      // Orbit interaction state
      this.orbit = { yaw: 0, pitch: 0, zoom: 1, active: false };
      this.shakes = [];
      this.cuts = [];

      this._initGL();
    }

    resize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(320, Math.round(w * dpr));
      const ch = Math.max(240, Math.round(h * dpr));
      if (this.glc.width !== cw || this.glc.height !== ch) {
        this.glc.width = cw;
        this.glc.height = ch;
        this.out.width = cw;
        this.out.height = ch;
        this.W = cw;
        this.H = ch;
      }
    }

    _R() {
      this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }

    _initGL() {
      const gl = this.gl;
      const prog = (vs, fs) => {
        const p = gl.createProgram();
        for (const [t, s] of [
          [gl.VERTEX_SHADER, vs],
          [gl.FRAGMENT_SHADER, fs],
        ]) {
          const sh = gl.createShader(t);
          gl.shaderSource(sh, s);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
            throw new Error(gl.getShaderInfoLog(sh));
          gl.attachShader(p, sh);
        }
        gl.bindAttribLocation(p, 0, "aP");
        gl.bindAttribLocation(p, 1, "aN");
        gl.bindAttribLocation(p, 2, "aO");
        gl.bindAttribLocation(p, 3, "aC");
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
          throw new Error(gl.getProgramInfoLog(p));
        return p;
      };

      this.PM = prog(VS, FS);
      this.PS = prog(SVS, SFS);
      this.U = {};
      for (const n of [
        "uVP",
        "uM",
        "uNM",
        "uOut",
        "uCam",
        "uBob",
        "uT",
        "uCol",
        "uA",
        "uMode",
        "uUnlit",
        "uTint",
        "uTA",
        "uLight",
        "uFog",
        "uFogR",
      ]) {
        this.U[n] = gl.getUniformLocation(this.PM, n);
      }

      this.sqb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.sqb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.SU = gl.getUniformLocation(this.PS, "uT");
      this.SIndoor = gl.getUniformLocation(this.PS, "uIndoor");
      this.SPL = gl.getAttribLocation(this.PS, "p");

      this.GEO = new Map();
      for (const k in P) {
        const arr = P[k];
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        this.GEO.set(P[k], { b, n: arr.length / 12 });
      }
    }

    ensureVenue(sport) {
      this.currentSport = sport;
      if (this.venues[sport]) return this.venues[sport];
      if (sport === "football") this.venues[sport] = this._buildFootball();
      else if (sport === "basketball") this.venues[sport] = this._buildBasketball();
      else if (sport === "volleyball") this.venues[sport] = this._buildVolleyball();
      return this.venues[sport];
    }

    _buildFootball() {
      const gl = this.gl;
      const mb = new MB(gl);
      const C = { grass1: hx("#38b24f"), grass2: hx("#2e9f46"), white: [1, 1, 1] };
      mb.add(P.pl, new X().t(0, -0.08, 0).s(600, 1, 500).m, hx("#1c7a3a"));
      for (let i = 0; i < 15; i++) {
        mb.add(P.pl, new X().t(-52.5 + 3.5 + i * 7, 0, 0).s(7, 1, 68).m, i % 2 ? C.grass1 : C.grass2);
      }
      const ln = (x1, z1, x2, z2, w) => {
        w = w || 0.34;
        const l = Math.hypot(x2 - x1, z2 - z1);
        mb.add(
          P.box,
          new X()
            .t((x1 + x2) / 2, 0.03, (z1 + z2) / 2)
            .ry(-Math.atan2(z2 - z1, x2 - x1))
            .s(l + w * 0.5, 0.05, w).m,
          C.white
        );
      };
      ln(-52.5, -34, 52.5, -34);
      ln(-52.5, 34, 52.5, 34);
      ln(-52.5, -34, -52.5, 34);
      ln(52.5, -34, 52.5, 34);
      ln(0, -34, 0, 34, 0.45);

      const circ = (cx, cz, r, a0, a1, n) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + ((a1 - a0) * i) / n,
            b = a0 + ((a1 - a0) * (i + 1)) / n;
          ln(cx + r * Math.cos(a), cz + r * Math.sin(a), cx + r * Math.cos(b), cz + r * Math.sin(b));
        }
      };
      circ(0, 0, 9.15, 0, Math.PI * 2, 42);
      for (const s of [1, -1]) {
        const xe = 52.5 * s;
        ln(xe, -20.16, xe - 16.5 * s, -20.16);
        ln(xe - 16.5 * s, -20.16, xe - 16.5 * s, 20.16);
        ln(xe - 16.5 * s, 20.16, xe, 20.16);
        ln(xe, -9.16, xe - 5.5 * s, -9.16);
        ln(xe - 5.5 * s, -9.16, xe - 5.5 * s, 9.16);
        ln(xe - 5.5 * s, 9.16, xe, 9.16);
        mb.add(P.cyl, new X().t(xe - 11 * s, 0.03, 0).s(0.4, 0.05, 0.4).m, C.white);
        const a = Math.acos(5.5 / 9.15);
        if (s > 0) circ(xe - 11, 0, 9.15, Math.PI - a, Math.PI + a, 16);
        else circ(xe + 11, 0, 9.15, -a, a, 16);

        const post = hx("#f4f4f4");
        for (const z of [-3.66, 3.66])
          mb.add(P.cyl, new X().t(xe, 1.22, z).s(0.12, 2.44, 0.12).m, post);
        mb.add(P.cyl, new X().t(xe, 2.44, 0).rx(Math.PI / 2).s(0.12, 7.32, 0.12).m, post);
        for (const z of [-3.66, 3.66])
          mb.add(P.cyl, new X().t(xe + 2.2 * s, 1.22, z).s(0.07, 2.44, 0.07).m, post);
        mb.add(P.cyl, new X().t(xe + 2.2 * s, 2.44, 0).rx(Math.PI / 2).s(0.07, 7.32, 0.07).m, post);
        for (const z of [-3.66, 3.66])
          mb.add(P.cyl, new X().t(xe + 1.1 * s, 2.44, z).rz(Math.PI / 2).s(0.07, 2.2, 0.07).m, post);
      }

      // Corner flags
      for (const sx of [-52.5, 52.5]) {
        for (const sz of [-34, 34]) {
          mb.add(P.cyl, new X().t(sx, 0.75, sz).s(0.06, 1.5, 0.06).m, [1, 1, 1]);
          mb.add(P.box, new X().t(sx, 1.35, sz + (sz > 0 ? -0.3 : 0.3)).s(0.04, 0.38, 0.6).m, hx("#ffd21f"));
        }
      }

      const bc = ["#e63946", "#ffffff", "#1d4ed8", "#ffd21f", "#111827"].map(hx);
      let bi = 0;
      for (let z = -34; z < 34; z += 4.2)
        for (const s of [1, -1]) mb.add(P.box, new X().t(56.8 * s, 0.6, z + 2).s(0.4, 1.2, 4).m, bc[bi++ % 5]);
      for (let x = -52; x < 52; x += 4.2)
        for (const s of [1, -1]) mb.add(P.box, new X().t(x + 2, 0.6, 38 * s).s(4, 1.2, 0.4).m, bc[bi++ % 5]);

      this._addSpectators(mb, 59, 41, 8, 1.4, 84, 86, 1.35);
      for (const [x, z] of [
        [66, 50],
        [66, -50],
        [-66, 50],
        [-66, -50],
      ]) {
        mb.add(P.cyl, new X().t(x, 26, z).s(1, 52, 1).m, hx("#555d6b"));
      }

      const nb = new MB(gl),
        nc = hx("#e9eef5");
      for (const s of [1, -1]) {
        const xe = 52.5 * s;
        for (let z = -3.66; z <= 3.67; z += 0.55)
          nb.add(P.box, new X().t(xe + 2.2 * s, 1.22, z).s(0.03, 2.44, 0.03).m, nc);
        for (let y = 0; y <= 2.44; y += 0.45)
          nb.add(P.box, new X().t(xe + 2.2 * s, y, 0).s(0.03, 0.03, 7.32).m, nc);
        for (const z of [-3.66, 3.66]) {
          for (let y = 0; y <= 2.44; y += 0.45)
            nb.add(P.box, new X().t(xe + 1.1 * s, y, z).s(2.2, 0.03, 0.03).m, nc);
        }
        for (let z = -3.66; z <= 3.67; z += 0.55)
          nb.add(P.box, new X().t(xe + 1.1 * s, 2.44, z).s(2.2, 0.03, 0.03).m, nc);
      }

      return {
        staticGeo: mb.geo(),
        netGeo: nb.geo(),
        indoor: false,
        fogColor: [0.78, 0.9, 1],
        fogRange: [170, 330],
        floodlights: [
          [66, 53, 50],
          [66, 53, -50],
          [-66, 53, 50],
          [-66, 53, -50],
        ],
      };
    }

    _buildBasketball() {
      const gl = this.gl;
      const mb = new MB(gl);
      // Dark indoor floor surround
      mb.add(P.pl, new X().t(0, -0.08, 0).s(180, 1, 160).m, hx("#111827"));
      // Court border apron
      mb.add(P.pl, new X().t(0, -0.02, 0).s(33, 1, 20).m, hx("#1e3a8a"));
      // Hardwood planks (28m x 15m -> x: -14..14, z: -7.5..7.5)
      const wood1 = hx("#dfa35c"),
        wood2 = hx("#d09148");
      for (let i = 0; i < 14; i++) {
        mb.add(P.pl, new X().t(-13 + i * 2, 0, 0).s(2, 1, 15).m, i % 2 ? wood1 : wood2);
      }
      // Painted keys (garrafão: 5.8m deep x 4.9m wide)
      const keyCol = hx("#1d4ed8");
      mb.add(P.pl, new X().t(14 - 2.9, 0.015, 0).s(5.8, 1, 4.9).m, keyCol);
      mb.add(P.pl, new X().t(-14 + 2.9, 0.015, 0).s(5.8, 1, 4.9).m, keyCol);
      // Center circle paint
      mb.add(P.cyl, new X().t(0, 0.015, 0).s(1.8, 0.02, 1.8).m, keyCol);

      const WHL = [1, 1, 1];
      const ln = (x1, z1, x2, z2, w) => {
        w = w || 0.14;
        const l = Math.hypot(x2 - x1, z2 - z1);
        mb.add(
          P.box,
          new X()
            .t((x1 + x2) / 2, 0.03, (z1 + z2) / 2)
            .ry(-Math.atan2(z2 - z1, x2 - x1))
            .s(l + w * 0.5, 0.04, w).m,
          WHL
        );
      };
      // Outer lines + half court
      ln(-14, -7.5, 14, -7.5);
      ln(-14, 7.5, 14, 7.5);
      ln(-14, -7.5, -14, 7.5);
      ln(14, -7.5, 14, 7.5);
      ln(0, -7.5, 0, 7.5, 0.16);

      const circ = (cx, cz, r, a0, a1, n) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + ((a1 - a0) * i) / n,
            b = a0 + ((a1 - a0) * (i + 1)) / n;
          ln(cx + r * Math.cos(a), cz + r * Math.sin(a), cx + r * Math.cos(b), cz + r * Math.sin(b));
        }
      };
      circ(0, 0, 1.8, 0, Math.PI * 2, 32);

      // Keys, free-throw circles, 3-point arcs & hoops
      for (const s of [1, -1]) {
        const xe = 14 * s;
        ln(xe, -2.45, xe - 5.8 * s, -2.45);
        ln(xe - 5.8 * s, -2.45, xe - 5.8 * s, 2.45);
        ln(xe - 5.8 * s, 2.45, xe, 2.45);
        circ(xe - 5.8 * s, 0, 1.8, 0, Math.PI * 2, 24);
        // 3-point arc (radius 6.75m from basket center at xe - 1.575*s)
        const bx = xe - 1.575 * s;
        ln(xe, -6.6, bx, -6.6);
        ln(xe, 6.6, bx, 6.6);
        if (s > 0) circ(bx, 0, 6.75, Math.PI - 1.38, Math.PI + 1.38, 28);
        else circ(bx, 0, 6.75, -1.38, 1.38, 28);

        // Stanchion + backboard + rim
        mb.add(P.box, new X().t(xe + 1.1 * s, 1.65, 0).s(0.45, 3.3, 0.45).m, hx("#1e293b"));
        mb.add(P.box, new X().t(xe + 0.25 * s, 3.35, 0).s(2.1, 0.28, 0.3).m, hx("#1e293b"));
        // Backboard frame
        mb.add(P.box, new X().t(xe - 0.85 * s, 3.45, 0).s(0.1, 1.15, 1.85).m, hx("#e2e8f0"));
        mb.add(P.box, new X().t(xe - 0.88 * s, 3.32, 0).s(0.06, 0.48, 0.62).m, hx("#f97316"));
        // Shot clock box above backboard
        mb.add(P.box, new X().t(xe - 0.85 * s, 4.35, 0).s(0.28, 0.55, 0.85).m, hx("#0f172a"));
        // Rim (height 3.05m)
        mb.add(P.tor, new X().t(bx, 3.05, 0).s(0.42, 0.55, 0.42).m, hx("#f97316"));
        // Net cones
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          mb.add(
            P.cyl,
            new X()
              .t(bx + Math.cos(ang) * 0.34, 2.75, Math.sin(ang) * 0.34)
              .s(0.025, 0.58, 0.025).m,
            WHL
          );
        }
      }

      // Bench & indoor stands
      this._addSpectators(mb, 18.5, 11, 5, 1.25, 34, 38, 1.15);

      return {
        staticGeo: mb.geo(),
        netGeo: null,
        indoor: true,
        fogColor: [0.08, 0.12, 0.2],
        fogRange: [75, 160],
        floodlights: [],
      };
    }

    _buildVolleyball() {
      const gl = this.gl;
      const mb = new MB(gl);
      mb.add(P.pl, new X().t(0, -0.08, 0).s(160, 1, 140).m, hx("#0f172a"));
      // Outer blue-teal free zone
      mb.add(P.pl, new X().t(0, -0.02, 0).s(26, 1, 16).m, hx("#0284c7"));
      // Inner orange court (18m x 9m -> x: -9..9, z: -4.5..4.5)
      mb.add(P.pl, new X().t(0, 0.01, 0).s(18, 1, 9).m, hx("#f97316"));
      // Subtle front zone contrast (3m each side of net)
      mb.add(P.pl, new X().t(0, 0.015, 0).s(6, 1, 9).m, hx("#fb923c"));

      const WHL = [1, 1, 1];
      const ln = (x1, z1, x2, z2, w) => {
        w = w || 0.1;
        const l = Math.hypot(x2 - x1, z2 - z1);
        mb.add(
          P.box,
          new X()
            .t((x1 + x2) / 2, 0.03, (z1 + z2) / 2)
            .ry(-Math.atan2(z2 - z1, x2 - x1))
            .s(l + w * 0.5, 0.035, w).m,
          WHL
        );
      };
      // Court boundary, center line, 3m attack lines
      ln(-9, -4.5, 9, -4.5);
      ln(-9, 4.5, 9, 4.5);
      ln(-9, -4.5, -9, 4.5);
      ln(9, -4.5, 9, 4.5);
      ln(0, -4.5, 0, 4.5, 0.12);
      ln(-3, -4.5, -3, 4.5);
      ln(3, -4.5, 3, 4.5);

      // Net poles (z = -5.1, +5.1)
      for (const sz of [-5.1, 5.1]) {
        mb.add(P.cyl, new X().t(0, 1.3, sz).s(0.12, 2.6, 0.12).m, hx("#eab308"));
      }
      // Referee stand at z = -5.4
      mb.add(P.box, new X().t(0, 1.1, -5.65).s(0.7, 2.2, 0.6).m, hx("#334155"));

      // Top & bottom net bands (height 1.43m .. 2.43m)
      mb.add(P.box, new X().t(0, 2.43, 0).s(0.08, 0.1, 9.6).m, WHL);
      mb.add(P.box, new X().t(0, 1.43, 0).s(0.07, 0.07, 9.6).m, WHL);
      // Antennas (red/white alternating segments at z = +-4.5, height 2.43..3.23)
      for (const sz of [-4.5, 4.5]) {
        for (let k = 0; k < 8; k++) {
          mb.add(
            P.cyl,
            new X().t(0, 2.48 + k * 0.1, sz).s(0.035, 0.1, 0.035).m,
            k % 2 ? WHL : hx("#ef4444")
          );
        }
      }

      // Indoor stands
      this._addSpectators(mb, 15.5, 10, 5, 1.25, 28, 30, 1.15);

      // Net mesh in separate geo so it draws cleanly
      const nb = new MB(gl),
        nc = hx("#e2e8f0");
      for (let z = -4.5; z <= 4.51; z += 0.35) {
        nb.add(P.box, new X().t(0, 1.93, z).s(0.025, 1.0, 0.025).m, nc);
      }
      for (let y = 1.45; y <= 2.42; y += 0.24) {
        nb.add(P.box, new X().t(0, y, 0).s(0.025, 0.025, 9.0).m, nc);
      }

      return {
        staticGeo: mb.geo(),
        netGeo: nb.geo(),
        indoor: true,
        fogColor: [0.06, 0.1, 0.18],
        fogRange: [65, 145],
        floodlights: [],
      };
    }

    _addSpectators(mb, startX, startZ, rows, step, lenZ, lenX, rise) {
      const cc = [
        "#e63946",
        "#ffd21f",
        "#2a9d8f",
        "#ffffff",
        "#3a86ff",
        "#ff7b00",
        "#1d3557",
        "#8338ec",
        "#22c55e",
      ].map(hx);
      const spect = (x, y, z) => {
        const ph = this._R() * 6.28;
        mb.add(P.box, new X().t(x, y + 0.5, z).s(0.85, 1, 0.65).m, cc[(this._R() * cc.length) | 0], ph, 1);
        mb.add(P.box, new X().t(x, y + 1.3, z).s(0.55, 0.55, 0.55).m, SKIN[(this._R() * 5) | 0], ph, 1);
      };
      for (const s of [1, -1]) {
        for (let r = 0; r < rows; r++) {
          const xr = (startX + r * step) * s,
            h = 0.7 + r * rise;
          mb.add(P.box, new X().t(xr, h / 2, 0).s(step, h, lenZ).m, hx(r % 2 ? "#475569" : "#334155"));
          for (let z = -lenZ * 0.45; z <= lenZ * 0.45; z += 1.55) spect(xr, h, z);
        }
      }
      for (const s of [1, -1]) {
        for (let r = 0; r < rows; r++) {
          const zr = (startZ + r * step) * s,
            h = 0.7 + r * rise;
          mb.add(P.box, new X().t(0, h / 2, zr).s(lenX, h, step).m, hx(r % 2 ? "#475569" : "#334155"));
          for (let x = -lenX * 0.45; x <= lenX * 0.45; x += 1.55) spect(x, h, zr);
        }
      }
    }

    _bindG(g) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, g.b);
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12);
      }
    }

    draw(prim, m, col, o) {
      o = o || {};
      if (o.a !== undefined && o.a < 1 && !o.now) {
        this.TQ.push([prim, m, col, o]);
        return;
      }
      this.drawNow(prim, m, col, o);
    }

    drawNow(prim, m, col, o) {
      const gl = this.gl,
        U = this.U;
      const g = prim.b ? prim : this.GEO.get(prim);
      this._bindG(g);
      gl.uniformMatrix4fv(U.uM, false, m);
      gl.uniformMatrix3fv(U.uNM, false, nmat(m));
      gl.uniform3fv(U.uCol, col);
      gl.uniform1f(U.uA, o.a === undefined ? 1 : o.a);
      gl.uniform1f(U.uUnlit, o.u ? 1 : 0);
      gl.uniform3fv(U.uTint, o.tint || [0, 0, 0]);
      gl.uniform1f(U.uTA, o.ta || 0);
      gl.uniform1f(U.uBob, o.bob || 0);
      if (o.ol) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.FRONT);
        gl.uniform1f(U.uOut, o.ol);
        gl.uniform1f(U.uMode, 1);
        gl.drawArrays(gl.TRIANGLES, 0, g.n);
        gl.disable(gl.CULL_FACE);
        gl.uniform1f(U.uOut, 0);
        gl.uniform1f(U.uMode, 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, g.n);
    }

    flushT() {
      const gl = this.gl;
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (const q of this.TQ) this.drawNow(q[0], q[1], q[2], q[3]);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      this.TQ.length = 0;
    }

    // Apply user orbit offset around the camera target!
    _applyOrbit(cam) {
      const [ex, ey, ez, tx, ty, tz, fov] = cam;
      const dx = ex - tx,
        dy = ey - ty,
        dz = ez - tz;
      const baseR = Math.hypot(dx, dy, dz) || 1;
      const baseYaw = Math.atan2(dz, dx);
      const basePitch = Math.asin(clamp(dy / baseR, -0.95, 0.95));

      const yaw = baseYaw + this.orbit.yaw;
      const pitch = clamp(basePitch + this.orbit.pitch, 0.06, 1.45);
      const r = clamp(baseR * this.orbit.zoom, 4.5, 130);

      const nx = tx + r * Math.cos(pitch) * Math.cos(yaw);
      const ny = ty + r * Math.sin(pitch);
      const nz = tz + r * Math.cos(pitch) * Math.sin(yaw);
      return [nx, ny, nz, tx, ty, tz, fov];
    }

    _shake(t) {
      let o = 0;
      for (const [e, a] of this.shakes) {
        const d = t - e;
        if (d > 0 && d < 1) o += a * Math.exp(-d * 7) * Math.sin(d * 55);
      }
      return o;
    }

    beginFrame(t, cheer, camRaw, sport) {
      const gl = this.gl,
        U = this.U;
      this.TT = t;
      this.seed = 99;
      this.TQ.length = 0;
      const venue = this.ensureVenue(sport || this.currentSport);

      const sh = this._shake(t);
      const c = this._applyOrbit(camRaw);
      const e = [c[0] + sh * 0.4, c[1] + sh * 0.3, c[2] + sh * 0.2],
        tg = [c[3], c[4], c[5]];
      this.CAMP = e;

      const V = lookAt(e, tg),
        Pm = persp((c[6] * Math.PI) / 180, this.W / this.H, 0.4, 420);
      this.VP = mul(Pm, V);

      gl.viewport(0, 0, this.W, this.H);
      gl.clearColor(venue.fogColor[0], venue.fogColor[1], venue.fogColor[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);

      gl.useProgram(this.PS);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.sqb);
      for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
      gl.enableVertexAttribArray(this.SPL);
      gl.vertexAttribPointer(this.SPL, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(this.SU, t);
      gl.uniform1f(this.SIndoor, venue.indoor ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(this.SPL);

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.PM);
      gl.uniformMatrix4fv(U.uVP, false, this.VP);
      gl.uniform3fv(U.uCam, e);
      gl.uniform3fv(U.uLight, nrm([0.35, 0.9, 0.3]));
      gl.uniform3fv(U.uFog, venue.fogColor);
      gl.uniform2fv(U.uFogR, venue.fogRange);
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uOut, 0);
      gl.uniform1f(U.uMode, 0);

      this.drawNow(venue.staticGeo, this.IDM, [1, 1, 1], { bob: 0.16 * (cheer || 0) });
      gl.disable(gl.CULL_FACE);
      if (venue.netGeo) this.drawNow(venue.netGeo, this.IDM, [1, 1, 1], { u: 1 });
      for (const [fx, fy, fz] of venue.floodlights) {
        this.drawNow(P.box, new X().t(fx, fy, fz).s(9, 5, 1.5).m, [1, 0.96, 0.8], { u: 1 });
      }
    }

    composite() {
      this.g2.clearRect(0, 0, this.W, this.H);
      this.g2.drawImage(this.glc, 0, 0);
    }

    endFrame(t, captionText) {
      if (captionText) this.drawCaption(t, captionText);
      for (const cu of this.cuts) {
        const d = t - cu;
        if (d >= 0 && d < 0.14) {
          this.g2.fillStyle = "rgba(255,255,255," + 0.55 * (1 - d / 0.14) + ")";
          this.g2.fillRect(0, 0, this.W, this.H);
        }
      }
      const vg = this.g2.createRadialGradient(
        this.W / 2,
        this.H / 2,
        this.H * 0.32,
        this.W / 2,
        this.H / 2,
        this.H * 0.78
      );
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,.32)");
      this.g2.fillStyle = vg;
      this.g2.fillRect(0, 0, this.W, this.H);
    }

    // ---------- 3D Game Elements
    player(o) {
      const T = TEAM[o.team] || TEAM.Y,
        S = o.sc || 1.15,
        sk = SKIN[o.skin || 0],
        hair = hx(o.hair || "#1b1b1b");
      const b = new X()
        .t(o.x, (o.y || 0) + (o.bob || 0), o.z)
        .ry(o.yaw || 0)
        .rx(o.lean || 0)
        .s(S);
      const tg = (n) => {
        const q = o.tg && o.tg[n];
        return q ? { tint: q[0], ta: q[1] } : {};
      };
      const pt = (m, g, col, ol, ex) =>
        this.draw(g, m.m, col, Object.assign({ ol: ol === undefined ? 0.85 : ol }, ex || {}));
      const sw = o.sw || 0;

      for (const sd of [-1, 1]) {
        let a = sd < 0 ? sw : -sw;
        if (sd > 0 && o.kick !== undefined) a = o.kick;
        if (sd < 0 && o.legL !== undefined) a = o.legL;
        const lg = b.c().t(0.2 * sd, 0.95, 0).rx(a);
        pt(lg.c().t(0, -0.42, 0).s(0.17, 0.86, 0.17), P.cyl, T.k, 0.7, tg("feet"));
        pt(lg.c().t(0, -0.9, 0.1).s(0.3, 0.17, 0.5), P.box, DK, 0.6, tg("feet"));
      }
      pt(b.c().t(0, 0.98, 0).s(0.66, 0.36, 0.44), P.box, T.s, 0.8);
      pt(b.c().t(0, 1.5, 0).s(0.42, 0.98, 0.32), P.cyl, T.j, 0.8, tg("body"));

      for (const sd of [-1, 1]) {
        let a = sd < 0 ? -sw * 0.9 : sw * 0.9;
        const ov = sd < 0 ? o.armL : o.armR;
        if (ov !== undefined) a = ov;
        const ar = b.c().t(0.5 * sd, 1.9, 0).rx(a).rz(sd * (o.armZ || 0.1));
        pt(ar.c().t(0, -0.4, 0).s(0.13, 0.8, 0.13), P.cyl, T.j, 0.7, tg("arms"));
        const hs = o.glove ? 0.2 : 0.15;
        pt(ar.c().t(0, -0.84, 0).s(hs), P.sph, o.glove ? hx("#a3e635") : sk, 0.7, tg("arms"));

        if (o.flag && sd > 0) {
          pt(ar.c().t(0, -1.4, 0).s(0.035, 1.1, 0.035), P.cyl, [0.9, 0.9, 0.9], 0.5);
          const w = Math.sin(this.TT * 14) * 0.12;
          pt(ar.c().t(0, -1.75, 0).rz(w).t(0.32, 0, 0).s(0.66, 0.46, 0.05), P.box, hx("#ffd21f"), 0.7);
          pt(ar.c().t(0, -1.75, 0).rz(w).t(0.32, -0.12, 0).s(0.5, 0.14, 0.07), P.box, hx("#e63946"), 0);
        }
        if (o.card && sd > 0) {
          const cCol = o.card === "red" ? hx("#ef4444") : hx("#facc15");
          pt(ar.c().t(0, -1.15, 0).s(0.38, 0.55, 0.04), P.box, cCol, 0.7);
        }
      }

      pt(b.c().t(0, 2.48, 0).s(0.58), P.sph, sk, 0.85, tg("head"));
      pt(b.c().t(0, 2.6, -0.1).s(0.6, 0.52, 0.6), P.sph, hair, 0.5, tg("head"));
      for (const sd of [-1, 1]) {
        pt(b.c().t(0.2 * sd, 2.5, 0.5).s(0.14, 0.17, 0.07), P.sph, WH, 0);
        pt(b.c().t(0.2 * sd, 2.49, 0.56).s(0.07, 0.09, 0.04), P.sph, DK, 0);
      }
      pt(b.c().t(0, 2.22, 0.54).s(0.17, 0.04 + (o.mouth || 0) * 0.13, 0.05), P.box, hx("#7a1f2b"), 0);
      if (o.team === "REF" || o.whistle) {
        pt(b.c().t(0.1, 2.22, 0.62).s(0.09), P.sph, hx("#ffd21f"), 0);
      }

      this.draw(P.cyl, new X().t(o.x, 0.04, o.z).s(1.0 * S, 0.02, 0.8 * S).m, [0, 0, 0], { a: 0.28, u: 1 });
      if (o.ring) {
        const c = o.ring[0],
          pul = 1 + 0.08 * Math.sin(this.TT * 9);
        this.draw(P.tor, new X().t(o.x, 0.12, o.z).s(1.7 * pul).m, c, {
          a: o.ring[1] === undefined ? 0.95 : o.ring[1],
          u: 1,
        });
      }
    }

    ballDraw(x, y, z, spin, r, type) {
      r = r || 0.52;
      const prim = type === "basketball" ? P.bball : type === "volleyball" ? P.vball : P.ball;
      this.draw(prim, new X().t(x, y, z).rx(spin * 0.7).rz(spin).s(r).m, [1, 1, 1], { ol: 0.5 });
      this.draw(
        P.cyl,
        new X().t(x, 0.045, z).s(r * 1.1 * (1 + y * 0.12), 0.02, r * 1.1 * (1 + y * 0.12)).m,
        [0, 0, 0],
        { a: 0.28 / (1 + y * 0.3), u: 1 }
      );
    }

    wall(x, z0, z1, h, col, prog, al) {
      const L = (z1 - z0) * clamp(prog);
      if (L < 0.05) return;
      const zc = z0 + L / 2;
      this.draw(P.box, new X().t(x, h / 2, zc).s(0.16, h, L).m, col, { a: al || 0.3, u: 1 });
      this.draw(P.box, new X().t(x, 0.07, zc).s(0.55, 0.08, L).m, col, { u: 1 });
    }

    wallZ(z, x0, x1, h, col, prog, al) {
      const L = (x1 - x0) * clamp(prog);
      if (L < 0.05) return;
      const xc = x0 + L / 2;
      this.draw(P.box, new X().t(xc, h / 2, z).s(L, h, 0.16).m, col, { a: al || 0.3, u: 1 });
      this.draw(P.box, new X().t(xc, 0.07, z).s(L, 0.08, 0.55).m, col, { u: 1 });
    }

    zoneHighlight(x, z, w, d, col, al) {
      this.draw(P.pl, new X().t(x, 0.05, z).s(w, 1, d).m, col, { a: al || 0.32, u: 1 });
    }

    arcTrail(pts, col, r) {
      for (const p of pts) {
        this.draw(P.sph, new X().t(p[0], p[1], p[2]).s(r || 0.14).m, col, { u: 1, a: p[3] || 0.85 });
      }
    }

    drawBook(t, open, pos, spin, sc) {
      const base = new X().t(pos[0], pos[1] + Math.sin(t * 2.2) * 0.25, pos[2]).ry(spin).rx(0.25).s(sc || 1);
      const cov = hx("#1d4ed8"),
        pg = [0.97, 0.95, 0.88];
      this.draw(P.box, base.c().t(0, -0.38, 0).s(3.5, 0.2, 4.7).m, cov, { ol: 0.7 });
      this.draw(P.box, base.c().t(0, 0, 0).s(3.2, 0.55, 4.4).m, pg, { ol: 0.6 });
      this.draw(P.box, base.c().t(-1.75, 0, 0).s(0.28, 0.9, 4.7).m, hx("#1e3a8a"), { ol: 0.6 });
      const lid = base.c().t(-1.65, 0.4, 0).rz(open * Math.PI * 0.82);
      this.draw(P.box, lid.c().t(1.75, 0, 0).s(3.5, 0.2, 4.7).m, cov, { ol: 0.7 });
      this.draw(P.box, lid.c().t(1.75, 0.12, 0).s(2.4, 0.08, 1.2).m, hx("#ffd21f"), { ol: 0.4 });
      return base;
    }

    confetti(t, t0, o, n, spread) {
      const d = t - t0;
      if (d < 0) return;
      const pal = ["#ffd21f", "#e63946", "#3a86ff", "#22c55e", "#ffffff", "#ff7b00"].map(hx);
      for (let i = 0; i < n; i++) {
        const s1 = Math.sin(i * 12.9898) * 43758.5453,
          r1 = s1 - Math.floor(s1),
          s2 = Math.sin(i * 78.233) * 12345.678,
          r2 = s2 - Math.floor(s2),
          s3 = Math.sin(i * 39.3468) * 7461.12,
          r3 = s3 - Math.floor(s3);
        const vx = (r1 - 0.5) * spread,
          vz = (r2 - 0.5) * spread,
          vy = 5 + r3 * 8;
        const y = o[1] + vy * d - 9 * d * d * 0.5;
        if (y < 0.05 && d > 1) continue;
        this.draw(
          P.box,
          new X().t(o[0] + vx * d, Math.max(0.05, y), o[2] + vz * d).rx(d * (4 + r1 * 6)).rz(d * (3 + r2 * 5)).s(0.3, 0.06, 0.2).m,
          pal[i % 6],
          { u: 1 }
        );
      }
    }

    // ---------- 2D Projection & Overlays
    proj(x, y, z) {
      const m = this.VP,
        cx = m[0] * x + m[4] * y + m[8] * z + m[12],
        cy = m[1] * x + m[5] * y + m[9] * z + m[13],
        cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= 0.01) return null;
      return [((cx / cw) * 0.5 + 0.5) * this.W, (1 - ((cy / cw) * 0.5 + 0.5)) * this.H, cw];
    }

    _rr(x, y, w, h, r) {
      const g2 = this.g2;
      g2.beginPath();
      g2.moveTo(x + r, y);
      g2.arcTo(x + w, y, x + w, y + h, r);
      g2.arcTo(x + w, y + h, x, y + h, r);
      g2.arcTo(x, y + h, x, y, r);
      g2.arcTo(x, y, x + w, y, r);
      g2.closePath();
    }

    pill(px, py, text, o) {
      o = o || {};
      const g2 = this.g2,
        scaleFactor = Math.min(this.W, this.H) / 720;
      const sz = (o.sz || 24) * clamp(scaleFactor, 0.65, 1.3),
        sc = o.sc === undefined ? 1 : o.sc;
      if (sc <= 0.01) return;
      g2.save();
      g2.globalAlpha = o.al === undefined ? 1 : o.al;
      g2.translate(px, py);
      g2.scale(sc, sc);
      g2.rotate(o.rot || 0);
      g2.font = "800 " + sz + "px " + FONT;
      const ic = o.icon ? sz * 1.4 : 0;
      const tw = g2.measureText(text).width + ic;
      const w = tw + sz * 1.1,
        h = sz * 1.65;
      g2.fillStyle = "rgba(0,0,0,.38)";
      this._rr(-w / 2 + 3, -h / 2 + 5, w, h, h / 2);
      g2.fill();
      g2.fillStyle = o.bg || "#ffffff";
      this._rr(-w / 2, -h / 2, w, h, h / 2);
      g2.fill();
      g2.lineWidth = Math.max(2.5, sz * 0.16);
      g2.strokeStyle = o.bd || "#111";
      g2.stroke();
      g2.textAlign = "left";
      g2.textBaseline = "middle";
      g2.fillStyle = o.fg || "#111";
      g2.fillText(text, -w / 2 + sz * 0.55 + ic, 1);

      if (o.icon) {
        const cx = -w / 2 + sz * 0.55 + sz * 0.55,
          cy = 0,
          r = sz * 0.52;
        g2.fillStyle = o.icon === "ok" ? "#16a34a" : "#dc2626";
        g2.beginPath();
        g2.arc(cx, cy, r, 0, Math.PI * 2);
        g2.fill();
        g2.lineWidth = sz * 0.14;
        g2.strokeStyle = "#fff";
        g2.lineCap = "round";
        g2.beginPath();
        if (o.icon === "ok") {
          g2.moveTo(cx - r * 0.45, cy);
          g2.lineTo(cx - r * 0.1, cy + r * 0.38);
          g2.lineTo(cx + r * 0.5, cy - r * 0.35);
        } else {
          g2.moveTo(cx - r * 0.4, cy - r * 0.4);
          g2.lineTo(cx + r * 0.4, cy + r * 0.4);
          g2.moveTo(cx + r * 0.4, cy - r * 0.4);
          g2.lineTo(cx - r * 0.4, cy + r * 0.4);
        }
        g2.stroke();
      }
      g2.restore();
    }

    bigText(text, x, y, sz, o) {
      o = o || {};
      const g2 = this.g2,
        scaleFactor = Math.min(this.W, this.H) / 720;
      const fs = sz * clamp(scaleFactor, 0.65, 1.3);
      g2.save();
      g2.globalAlpha = o.al === undefined ? 1 : o.al;
      g2.translate(x, y);
      g2.scale(o.sc === undefined ? 1 : o.sc, o.sc === undefined ? 1 : o.sc);
      g2.rotate(o.rot || 0);
      g2.font = "900 " + fs + "px " + FONT;
      g2.textAlign = "center";
      g2.textBaseline = "middle";
      g2.lineJoin = "round";
      g2.lineWidth = fs * 0.22;
      g2.strokeStyle = o.st || "#111";
      g2.strokeText(text, 0, fs * 0.06);
      g2.lineWidth = fs * 0.16;
      g2.strokeText(text, 0, 0);
      g2.fillStyle = o.fg || "#fff";
      g2.fillText(text, 0, 0);
      g2.restore();
    }

    drawCaption(t, text) {
      const g2 = this.g2;
      const words = text.split(" ");
      let hl = false;
      const toks = [];
      for (let w of words) {
        let on = hl;
        if (w.startsWith("*")) {
          hl = true;
          on = true;
          w = w.slice(1);
        }
        if (w.includes("*")) {
          hl = false;
          w = w.replace(/\*/g, "");
        }
        toks.push([w, on]);
      }
      const scaleFactor = Math.min(this.W, this.H) / 720;
      const sz = Math.round(32 * clamp(scaleFactor, 0.72, 1.25));
      g2.save();
      g2.font = "800 " + sz + "px " + FONT;
      const maxw = this.W * 0.86;
      const lines = [];
      let cur = [],
        cw = 0;
      const sp = g2.measureText(" ").width;
      for (const tk of toks) {
        const w = g2.measureText(tk[0]).width;
        if (cw + w > maxw && cur.length) {
          lines.push([cur, cw - sp]);
          cur = [];
          cw = 0;
        }
        cur.push(tk);
        cw += w + sp;
      }
      lines.push([cur, cw - sp]);

      const lh = sz * 1.25,
        y0 = this.H * 0.84 - (lines.length * lh) / 2;
      g2.textBaseline = "middle";
      g2.lineJoin = "round";
      lines.forEach((ln, i) => {
        let x = this.W / 2 - ln[1] / 2;
        const y = y0 + i * lh;
        for (const tk of ln[0]) {
          const w = g2.measureText(tk[0]).width;
          g2.lineWidth = Math.max(6, sz * 0.26);
          g2.strokeStyle = "#111";
          g2.strokeText(tk[0], x, y);
          g2.fillStyle = tk[1] ? "#ffd21f" : "#fff";
          g2.fillText(tk[0], x, y);
          x += w + sp;
        }
      });
      g2.restore();
    }
  }

  global.ToonEngine3D = ToonEngine3D;
  global.ToonUtils = {
    X,
    P,
    clamp,
    sst,
    eio,
    eob,
    lerp,
    hx,
  };
})(window);
