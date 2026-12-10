/* =========================================================
   SKILLS — curved infinite grid (Three.js engine)
   ---------------------------------------------------------
   createSkillsScene(container, { groups, onHover, onCoords })
   returns { setFilter(id|null), destroy() }
   ========================================================= */

import * as THREE from "three";

/* ---------- layout (in grid cells) ---------- */
const CLUSTER_COLS = 6; // clusters across one repeating block
const CLUSTER_ROWS = 4; // clusters down one repeating block
const PITCH_X = 6; // 4-cell cluster + 2-cell gap
const PITCH_Y = 4; // 2-cell cluster + 2-cell gap
const W = CLUSTER_COLS * PITCH_X; // 36 — world wraps every W cells
const H = CLUSTER_ROWS * PITCH_Y; // 16

// tiles inside one cluster (x, y from top-left, y goes down)
const SLOTS = [
  { x: 0, y: 0, w: 2, h: 1, kind: "title" },
  { x: 2, y: 0, w: 1, h: 1, kind: "skill" },
  { x: 3, y: 0, w: 1, h: 1, kind: "skill" },
  { x: 0, y: 1, w: 1, h: 1, kind: "skill" },
  { x: 1, y: 1, w: 1, h: 1, kind: "skill" },
  { x: 2, y: 1, w: 2, h: 1, kind: "wide" },
];

const GAP = 0.035; // hairline between tiles so the grid shows through
const BG = new THREE.Color("#111111");
const TEX_PX = 360; // texture pixels per cell

/* ---------- curve settings ---------- */
export const CURVE = {
  rx: 120, // horizontal radius (big = rows stay straight, like the reference)
  ry: 10, // vertical radius (the "globe" roll toward the horizon)
  tilt: -0.8, // tips the surface back so the top runs away
  camZ: 11.5,
  camY: -2.6,
  fov: 52,
};

/* ---------- the bend, shared by GLSL + JS picking ---------- */
const BEND_GLSL = /* glsl */ `
  uniform float uRx;
  uniform float uRy;
  uniform float uTilt;
  vec3 bend(vec3 p){
    float ax = p.x / uRx;
    float ay = p.y / uRy;
    vec3 q;
    q.x = uRx * sin(ax);
    q.y = uRy * sin(ay);
    q.z = p.z - uRx * (1.0 - cos(ax)) - uRy * (1.0 - cos(ay));
    float c = cos(uTilt), s = sin(uTilt);
    return vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c);
  }
`;

function bendJS(x, y, z = 0) {
  const ax = x / CURVE.rx;
  const ay = y / CURVE.ry;
  const qx = CURVE.rx * Math.sin(ax);
  const qy = CURVE.ry * Math.sin(ay);
  const qz = z - CURVE.rx * (1 - Math.cos(ax)) - CURVE.ry * (1 - Math.cos(ay));
  const c = Math.cos(CURVE.tilt);
  const s = Math.sin(CURVE.tilt);
  return new THREE.Vector3(qx, qy * c - qz * s, qy * s + qz * c);
}

const EDGE_FADE_GLSL = /* glsl */ `
  uniform vec2 uHalf;
  float edgeFade(vec3 p){
    float fx = 1.0 - smoothstep(uHalf.x - 5.0, uHalf.x - 0.6, abs(p.x));
    float fy = 1.0 - smoothstep(uHalf.y - 3.2, uHalf.y - 0.4, abs(p.y));
    return fx * fy;
  }
`;

/* ---------- helpers ---------- */
const mod = (a, n) => ((a % n) + n) % n;

const DEVICON = (name) => [
  `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-original.svg`,
  `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-plain.svg`,
  `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-original-wordmark.svg`,
];

function iconUrls(skill) {
  if (!skill.icon) return [];
  if (Array.isArray(skill.icon)) return skill.icon;
  if (/^(https?:)?\/|^data:/.test(skill.icon)) return [skill.icon];
  return DEVICON(skill.icon);
}

const imageCache = new Map();
function loadImage(urls) {
  const key = urls.join("|");
  if (imageCache.has(key)) return imageCache.get(key);
  const p = new Promise((resolve) => {
    let i = 0;
    const next = () => {
      if (i >= urls.length) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => {
        i += 1;
        next();
      };
      img.src = urls[i];
    };
    next();
  });
  imageCache.set(key, p);
  return p;
}

function hexA(hex, a) {
  const c = new THREE.Color(hex);
  return `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`;
}

function isLight(hex) {
  const c = new THREE.Color(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b > 0.6;
}

/* ---------- tile artwork (2D canvas → texture) ---------- */
const MONO = '"DM Mono", ui-monospace, monospace';
const SANS = '"DM Sans", system-ui, sans-serif';

function drawLogo(ctx, img, skill, cx, cy, size, accent) {
  if (img) {
    const r = img.width / img.height || 1;
    const w = r >= 1 ? size : size * r;
    const h = r >= 1 ? size / r : size;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  // designed fallback: monogram
  const label =
    skill.short || skill.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2);
  ctx.fillStyle = accent;
  ctx.font = `800 ${size * 0.5}px ${SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy + size * 0.03);
}

function paintTile(canvas, tile, img) {
  const ctx = canvas.getContext("2d");
  const { width: cw, height: ch } = canvas;
  const u = ch / 100; // 1% of tile height
  const { skill, group, kind, index } = tile;
  const accent = group.color;
  ctx.clearRect(0, 0, cw, ch);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  if (kind === "title") {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, cw, ch);
    const ink = isLight(accent) ? "#111" : "#fff";
    // fine diagonal texture
    ctx.strokeStyle = isLight(accent)
      ? "rgba(0,0,0,0.06)"
      : "rgba(255,255,255,0.08)";
    ctx.lineWidth = u * 0.4;
    for (let x = -ch; x < cw; x += u * 4) {
      ctx.beginPath();
      ctx.moveTo(x, ch);
      ctx.lineTo(x + ch, 0);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.font = `500 ${u * 7.5}px ${MONO}`;
    ctx.fillText(`/${String(group.order).padStart(2, "0")}`, u * 8, u * 15);
    ctx.textAlign = "right";
    ctx.fillText(`${group.skills.length} SKILLS`, cw - u * 8, u * 15);
    ctx.textAlign = "left";
    let fs = u * 25;
    ctx.font = `800 ${fs}px ${SANS}`;
    const maxW = cw - u * 16;
    while (
      ctx.measureText(group.title.toUpperCase()).width > maxW &&
      fs > u * 10
    ) {
      fs -= u;
      ctx.font = `800 ${fs}px ${SANS}`;
    }
    ctx.fillText(group.title.toUpperCase(), u * 7, ch - u * 26);
    ctx.font = `500 ${u * 7}px ${MONO}`;
    ctx.globalAlpha = 0.75;
    ctx.fillText((group.tagline || "").toUpperCase(), u * 8, ch - u * 11);
    ctx.globalAlpha = 1;
    return;
  }

  const light = !!skill.light;
  const base = light ? "#ecebe6" : "#1b1b1b";
  const ink = light ? "#121212" : "#f3f2ee";
  const brand = skill.color || accent;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, cw, ch);

  // brand glow
  const gx = kind === "wide" ? ch * 0.55 : cw / 2;
  const g = ctx.createRadialGradient(
    gx,
    ch * 0.45,
    0,
    gx,
    ch * 0.45,
    ch * 0.75,
  );
  g.addColorStop(0, hexA(brand, light ? 0.22 : 0.32));
  g.addColorStop(1, hexA(brand, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cw, ch);

  // dotted micro grid
  ctx.fillStyle = light ? "rgba(0,0,0,0.09)" : "rgba(255,255,255,0.07)";
  for (let y = u * 6; y < ch; y += u * 6)
    for (let x = u * 6; x < cw; x += u * 6)
      ctx.fillRect(x, y, u * 0.5, u * 0.5);

  // index + level
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.55;
  ctx.font = `500 ${u * 6.5}px ${MONO}`;
  ctx.fillText(String(index).padStart(2, "0"), u * 7, u * 12);
  ctx.textAlign = "right";
  ctx.fillText(`${skill.level}%`, cw - u * 7, u * 12);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;

  if (kind === "wide") {
    drawLogo(ctx, img, skill, ch * 0.55, ch * 0.48, ch * 0.5, brand);
    const tx = ch * 1.05;
    ctx.fillStyle = ink;
    let fs = u * 16;
    ctx.font = `800 ${fs}px ${SANS}`;
    while (ctx.measureText(skill.name).width > cw - tx - u * 8 && fs > u * 8) {
      fs -= u;
      ctx.font = `800 ${fs}px ${SANS}`;
    }
    ctx.fillText(skill.name, tx, ch * 0.47);
    ctx.globalAlpha = 0.65;
    ctx.font = `400 ${u * 6.4}px ${SANS}`;
    wrapText(
      ctx,
      skill.note || "",
      tx,
      ch * 0.47 + u * 12,
      cw - tx - u * 8,
      u * 8.2,
      2,
    );
    ctx.globalAlpha = 1;
    // level bar
    const bw = cw - tx - u * 8;
    ctx.fillStyle = light ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.12)";
    ctx.fillRect(tx, ch - u * 14, bw, u * 1.6);
    ctx.fillStyle = brand;
    ctx.fillRect(tx, ch - u * 14, (bw * skill.level) / 100, u * 1.6);
  } else {
    drawLogo(ctx, img, skill, cw / 2, ch * 0.47, ch * 0.4, brand);
    ctx.fillStyle = ink;
    let fs = u * 7.6;
    ctx.font = `500 ${fs}px ${MONO}`;
    const label = skill.name.toUpperCase();
    while (ctx.measureText(label).width > cw - u * 14 && fs > u * 4.5) {
      fs -= u * 0.3;
      ctx.font = `500 ${fs}px ${MONO}`;
    }
    ctx.fillText(label, u * 7, ch - u * 8);
    // level bar along bottom edge
    ctx.fillStyle = brand;
    ctx.fillRect(0, ch - u * 1.4, (cw * skill.level) / 100, u * 1.4);
  }
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lh;
      if (++lines >= maxLines - 1) {
        // last line: ellipsis if needed
        let rest = words.slice(i).join(" ");
        while (ctx.measureText(rest).width > maxW && rest.length > 3)
          rest = rest.slice(0, -4) + "…";
        ctx.fillText(rest, x, y);
        return;
      }
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}

/* ---------- shaders ---------- */
const tileVert = /* glsl */ `
  ${BEND_GLSL}
  ${EDGE_FADE_GLSL}
  uniform float uLift;
  varying vec2 vUv;
  varying float vFade;
  varying float vShade;
  void main(){
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vFade = edgeFade(wp.xyz);
    vec3 b = bend(vec3(wp.xy, uLift * 0.3));
    vShade = clamp(1.0 + b.z * 0.035, 0.45, 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(b, 1.0);
  }
`;

const tileFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uBg;
  uniform float uDim;
  uniform float uLift;
  uniform float uReveal;
  varying vec2 vUv;
  varying float vFade;
  varying float vShade;
  void main(){
    vec3 col = texture2D(uMap, vUv).rgb;
    // hover glow
    col += uLift * 0.025;
    // edge highlight on hover
    float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    col = mix(col, vec3(1.0), uLift * (1.0 - smoothstep(0.0, 0.012, e)) * 0.9);
    // filter dim → desaturate + darken
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(l) * 0.035, uDim);
    col *= vShade;
    float f = vFade * uReveal;
    gl_FragColor = vec4(mix(uBg, col, f), 1.0);
    #include <colorspace_fragment>
  }
`;

const gridVert = /* glsl */ `
  ${BEND_GLSL}
  ${EDGE_FADE_GLSL}
  varying float vFade;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vFade = edgeFade(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * vec4(bend(vec3(wp.xy, -0.01)), 1.0);
  }
`;
const gridFrag = /* glsl */ `
  uniform vec3 uBg;
  uniform float uReveal;
  varying float vFade;
  void main(){
    gl_FragColor = vec4(mix(uBg, vec3(0.045), vFade * uReveal), 1.0);
    #include <colorspace_fragment>
  }
`;

/* =========================================================
   MAIN
   ========================================================= */
export function createSkillsScene(container, opts = {}) {
  const { groups, onHover = () => {}, onCoords = () => {} } = opts;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  /* renderer */
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(BG, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "pan-y";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CURVE.fov, 1, 0.1, 200);
  camera.position.set(0, CURVE.camY, CURVE.camZ);
  camera.lookAt(0, CURVE.camY * 0.6, 0);

  const shared = {
    uRx: { value: CURVE.rx },
    uRy: { value: CURVE.ry },
    uTilt: { value: CURVE.tilt },
    uHalf: { value: new THREE.Vector2(W / 2, H / 2) },
    uBg: { value: BG.clone() },
    uReveal: { value: 0 },
  };

  /* grid lines */
  const gridGroup = new THREE.Group();
  {
    const pts = [];
    const ext = { x: W / 2 + 1, y: H / 2 + 1 };
    const step = 0.25;
    for (let x = -ext.x; x <= ext.x; x += 1)
      for (let y = -ext.y; y < ext.y; y += step)
        pts.push(x, y, 0, x, y + step, 0);
    for (let y = -ext.y; y <= ext.y; y += 1)
      for (let x = -ext.x; x < ext.x; x += step)
        pts.push(x, y, 0, x + step, y, 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: shared,
      vertexShader: gridVert,
      fragmentShader: gridFrag,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.renderOrder = -1;
    gridGroup.add(lines);
  }
  scene.add(gridGroup);

  /* build tiles from data */
  const clusterOrder = [];
  for (let r = 0; r < CLUSTER_ROWS; r++)
    for (let c = 0; c < CLUSTER_COLS; c++)
      clusterOrder.push(groups[(c + r * 2 + (r % 2) * 3) % groups.length]);

  const geoCache = {};
  const getGeo = (w, h) => {
    const k = `${w}x${h}`;
    if (!geoCache[k])
      geoCache[k] = new THREE.PlaneGeometry(w - GAP, h - GAP, w * 14, h * 14);
    return geoCache[k];
  };

  const texCache = new Map();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function getTexture(tile) {
    const key =
      tile.kind === "title"
        ? `t:${tile.group.id}`
        : `${tile.kind}:${tile.skill.name}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = TEX_PX * tile.w;
    canvas.height = TEX_PX * tile.h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const entry = { tex, canvas, tile };
    texCache.set(key, entry);
    return entry;
  }

  const tiles = [];
  const clusters = [];
  clusterOrder.forEach((group, i) => {
    const c = i % CLUSTER_COLS;
    const r = Math.floor(i / CLUSTER_COLS);
    // cluster centre in block coordinates (y up)
    const ccx = c * PITCH_X - W / 2 + 2 + 1;
    const ccy = H / 2 - r * PITCH_Y - 1 - 1;
    const cluster = { group, bx: ccx, by: ccy, tiles: [] };
    let si = 0;
    SLOTS.forEach((slot) => {
      let skill = null;
      if (slot.kind !== "title") {
        skill = group.skills[si % group.skills.length];
        si += 1;
      }
      const tile = {
        kind: slot.kind,
        w: slot.w,
        h: slot.h,
        group,
        skill,
        index: skill ? group.skills.indexOf(skill) + 1 : 0,
        // offset from cluster centre
        ox: slot.x + slot.w / 2 - 2,
        oy: -(slot.y + slot.h / 2) + 1,
      };
      const { tex } = getTexture(tile);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...shared,
          uMap: { value: tex },
          uDim: { value: 0 },
          uLift: { value: 0 },
        },
        vertexShader: tileVert,
        fragmentShader: tileFrag,
      });
      const mesh = new THREE.Mesh(getGeo(slot.w, slot.h), mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      tile.mesh = mesh;
      tile.lift = 0;
      tile.dim = 0;
      tiles.push(tile);
      cluster.tiles.push(tile);
    });
    clusters.push(cluster);
  });

  /* paint textures (after fonts, then again when each logo arrives) */
  let alive = true;
  const paintAll = () => {
    texCache.forEach((entry) => {
      paintTile(entry.canvas, entry.tile, entry.img || null);
      entry.tex.needsUpdate = true;
    });
  };
  paintAll();
  const fontsReady = document.fonts
    ? Promise.all([
        document.fonts.load(`800 40px "DM Sans"`),
        document.fonts.load(`400 40px "DM Sans"`),
        document.fonts.load(`500 40px "DM Mono"`),
      ]).catch(() => {})
    : Promise.resolve();
  fontsReady.then(() => {
    if (!alive) return;
    paintAll();
    texCache.forEach((entry) => {
      if (!entry.tile.skill) return;
      loadImage(iconUrls(entry.tile.skill)).then((img) => {
        if (!alive || !img) return;
        entry.img = img;
        paintTile(entry.canvas, entry.tile, img);
        entry.tex.needsUpdate = true;
      });
    });
  });

  /* ---------- motion state ---------- */
  const state = {
    offX: 0,
    offY: 0,
    velX: 0,
    velY: 0,
    auto: reduceMotion ? 0 : 0.55, // cells / second (content drifts down)
    autoNow: reduceMotion ? 0 : 0.55,
    dragging: false,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    mouse: new THREE.Vector2(-9, -9), // NDC
    mouseIn: false,
    hovered: null,
    filter: null,
    parallax: new THREE.Vector2(),
  };

  /* size */
  let vw = 1;
  let vh = 1;
  const resize = () => {
    vw = container.clientWidth || 1;
    vh = container.clientHeight || 1;
    renderer.setSize(vw, vh, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = vw / vh;
    // keep roughly the same horizontal coverage on narrow screens
    camera.fov = vw / vh < 1 ? CURVE.fov * 1.35 : CURVE.fov;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* ---------- input ---------- */
  const el = renderer.domElement;
  const toNDC = (e) => {
    const r = el.getBoundingClientRect();
    state.mouse.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    return r;
  };
  const cellPerPx = () => 22 / vw; // rough drag gain

  const onDown = (e) => {
    toNDC(e);
    state.mouseIn = true;
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastT = performance.now();
    state.velX = state.velY = 0;
    el.setPointerCapture?.(e.pointerId);
    container.classList.add("is-dragging");
  };
  const onMove = (e) => {
    toNDC(e);
    state.mouseIn = true;
    if (!state.dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - state.lastT) / 1000;
    const dx = (e.clientX - state.lastX) * cellPerPx();
    const dy = (e.clientY - state.lastY) * cellPerPx();
    state.offX += dx;
    state.offY -= dy;
    state.velX = dx / dt;
    state.velY = -dy / dt;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastT = now;
  };
  const onUp = (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    el.releasePointerCapture?.(e.pointerId);
    container.classList.remove("is-dragging");
    // clamp fling
    state.velX = THREE.MathUtils.clamp(state.velX, -30, 30);
    state.velY = THREE.MathUtils.clamp(state.velY, -30, 30);
  };
  const onLeave = (e) => {
    if (e.pointerType === "touch") return; // keep the tapped tile selected
    state.mouseIn = false;
    state.mouse.set(-9, -9);
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  el.addEventListener("pointerleave", onLeave);

  // page scroll nudges the grid (never traps the wheel)
  let lastScroll = window.scrollY;
  const onScroll = () => {
    const d = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    if (visible) state.velY += THREE.MathUtils.clamp(-d * 0.03, -4, 4);
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* run only when on screen */
  let visible = true;
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) {
      clock.getDelta();
      raf = requestAnimationFrame(loop);
    }
  });
  io.observe(container);

  /* ---------- picking (same bend in JS) ---------- */
  const v = new THREE.Vector3();
  const corners = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  function project(x, y, z) {
    v.copy(bendJS(x, y, z)).project(camera);
    return [v.x, v.y, v.z];
  }
  function inQuad(px, py, q) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = q[i];
      const [bx, by] = q[(i + 1) % 4];
      const cr = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (cr !== 0) {
        if (sign === 0) sign = Math.sign(cr);
        else if (Math.sign(cr) !== sign) return false;
      }
    }
    return true;
  }
  function pick() {
    if (!state.mouseIn || state.dragging) return null;
    const { x: mx, y: my } = state.mouse;
    let best = null;
    let bestZ = Infinity;
    for (const t of tiles) {
      const p = t.mesh.position;
      if (Math.abs(p.x) > W / 2 - 2 || Math.abs(p.y) > H / 2 - 1.2) continue;
      const q = corners.map(([cx, cy]) =>
        project(p.x + cx * (t.w - GAP), p.y + cy * (t.h - GAP), 0),
      );
      if (inQuad(mx, my, q)) {
        const z = q[0][2];
        if (z < bestZ) {
          bestZ = z;
          best = t;
        }
      }
    }
    return best;
  }

  /* ---------- loop ---------- */
  let lastT = performance.now();
  const clock = {
    getDelta() {
      const n = performance.now();
      const d = (n - lastT) / 1000;
      lastT = n;
      return d;
    },
  };
  let raf = 0;
  let coordsT = 0;
  const intro = { t: 0 };

  function loop() {
    raf = 0;
    if (!alive || !visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    intro.t = Math.min(1, intro.t + dt / 1.4);
    shared.uReveal.value = 1 - Math.pow(1 - intro.t, 3);

    // auto drift slows while you hover a tile
    const targetAuto = state.hovered || state.dragging ? 0 : state.auto;
    state.autoNow += (targetAuto - state.autoNow) * Math.min(1, dt * 3);

    if (!state.dragging) {
      state.offX += state.velX * dt;
      state.offY += state.velY * dt - state.autoNow * dt;
      const damp = Math.pow(0.04, dt);
      state.velX *= damp;
      state.velY *= damp;
    }

    // parallax toward the cursor
    const tx = state.mouseIn ? state.mouse.x : 0;
    const ty = state.mouseIn ? state.mouse.y : 0;
    state.parallax.x += (tx - state.parallax.x) * Math.min(1, dt * 2.5);
    state.parallax.y += (ty - state.parallax.y) * Math.min(1, dt * 2.5);
    camera.position.x = state.parallax.x * 0.9;
    camera.position.y = CURVE.camY + state.parallax.y * 0.5;
    camera.lookAt(state.parallax.x * 0.4, CURVE.camY * 0.6, 0);

    // grid slides by the fractional cell
    gridGroup.position.set(mod(state.offX, 1), mod(state.offY, 1), 0);

    // place clusters (wrap as a whole so tiles never split)
    for (const cl of clusters) {
      const cx = mod(cl.bx + state.offX + W / 2, W) - W / 2;
      const cy = mod(cl.by + state.offY + H / 2, H) - H / 2;
      for (const t of cl.tiles) t.mesh.position.set(cx + t.ox, cy + t.oy, 0);
    }

    // hover
    camera.updateMatrixWorld();
    const hit = pick();
    if (hit !== state.hovered) {
      state.hovered = hit;
      onHover(
        hit ? { kind: hit.kind, skill: hit.skill, group: hit.group } : null,
      );
      container.classList.toggle("is-hovering", !!hit);
    }

    // per-tile animation
    for (const t of tiles) {
      const tl = t === state.hovered ? 1 : 0;
      t.lift += (tl - t.lift) * Math.min(1, dt * 9);
      const td = state.filter && t.group.id !== state.filter ? 1 : 0;
      t.dim += (td - t.dim) * Math.min(1, dt * 6);
      t.mesh.material.uniforms.uLift.value = t.lift;
      t.mesh.material.uniforms.uDim.value = t.dim;
    }

    // corner read-outs (like the reference)
    coordsT += dt;
    if (coordsT > 0.06) {
      coordsT = 0;
      onCoords(state.offX * 1.873, state.offY * 2.417);
    }

    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setFilter(id) {
      state.filter = id || null;
    },
    nudge(dx, dy) {
      state.velX += dx;
      state.velY += dy;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      tiles.forEach((t) => t.mesh.material.dispose());
      Object.values(geoCache).forEach((g) => g.dispose());
      texCache.forEach((e) => e.tex.dispose());
      gridGroup.children.forEach((c) => {
        c.geometry.dispose();
        c.material.dispose();
      });
      renderer.dispose();
      el.remove();
    },
  };
}
