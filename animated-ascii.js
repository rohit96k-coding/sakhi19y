/*
 * Animated ASCII Portrait (Sakhi Edition — Full Frame, Fine Symbols & Magic Cursor)
 * ---------------------------------------------------------------------------------
 * Renders the FULL portrait cleanly centered between the top & bottom aesthetic
 * banners with fine ~5.4px symbols (zero empty holes), silky 60fps caching,
 * glowing golden-rose frame, swaying hair, and a lag-free magical cursor trail.
 */
(() => {
  "use strict";

  const RAMP = ".:-=+*#%@0$MW";        // clean crisp symbol ramp (zero gaps)
  const BG_RAMP = " .,:;~-";
  const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$&01";
  const FONT = "'Courier New', ui-monospace, Menlo, monospace";
  const CHAR_ASPECT = 0.6;
  const CHAR_SIZE = 4.4;               // ultra-fine crisp symbols for high clarity
  const REVEAL_SECONDS = 2.8;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.getElementById("portrait");
  const ctx = canvas.getContext("2d");

  let settings = window.BUILTIN_PORTRAIT_SETTINGS || window.PORTRAIT_SETTINGS || {};
  let image = null;       // original closed-eyes photo (sakhi-photo.jpg)
  let imageOpen = null;   // realistic open-eyes companion photo (sakhi-photo-open.jpg)
  let softUnderlay = null;
  let closedEyeUnderlay = null;
  let closedEyeSymbols = null;
  let settledCanvas = null;
  let sctx = null;
  let settledDpr = 1.5;

  let staticCells = [];
  let hairCells = [];
  let shimmerPool = [];
  let cols = 0, rows = 0, cellW = 0, cellH = 0, offsetX = 0, offsetY = 0;
  let stage = { x: 0, y: 0, w: 0, h: 0 };
  let bg = { cols: 0, rows: 0, w: 0, h: 0, skip: null };
  let mouseRadius = 170;
  let startTime = performance.now();
  let revealActive = false;

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, active: false, presence: 0 };
  const ripples = [];

  // Fixed-size object pool for lag-free magical mouse-arrow stardust trail
  const MAGIC_POOL_SIZE = 96;
  const magicPool = Array.from({ length: MAGIC_POOL_SIZE }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1,
    size: 8, rot: 0, vrot: 0, kind: 0, color: "#ffd166",
  }));
  let magicHead = 0;
  const MAGIC_COLORS = ["#ffd166", "#ff7eb6", "#7bdff2", "#fff3b0", "#ff9ebb"];

  function spawnMagicParticle(x, y, vx, vy) {
    const p = magicPool[magicHead];
    magicHead = (magicHead + 1) % MAGIC_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 8;
    p.y = y + (Math.random() - 0.5) * 8;
    p.vx = vx * 0.18 + (Math.random() - 0.5) * 1.1;
    p.vy = vy * 0.18 - 0.45 - Math.random() * 0.9;
    p.life = 0;
    p.maxLife = 0.55 + Math.random() * 0.55;
    p.size = 6 + Math.random() * 9;
    p.rot = Math.random() * 6.28;
    p.vrot = (Math.random() - 0.5) * 0.16;
    p.kind = Math.floor(Math.random() * 3); // 0 = 4-pt star, 1 = heart, 2 = orb
    p.color = MAGIC_COLORS[magicHead % MAGIC_COLORS.length];
  }

  const dust = Array.from({ length: 65 }, () => ({
    x: Math.random(), y: Math.random(), s: 0.25 + Math.random() * 0.75, p: Math.random() * 6.28,
  }));
  const floatSymbols = ["♡", "✦", "✧", "✿", "*"];
  const floaters = Array.from({ length: 22 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    speed: 0.012 + Math.random() * 0.018,
    sway: 0.4 + Math.random() * 1.1,
    phase: Math.random() * 6.28,
    ch: floatSymbols[i % floatSymbols.length],
    size: 12 + Math.random() * 7,
  }));

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const pointInPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  function resetSettledCanvas() {
    if (!settledCanvas || !cols || !rows) return;
    const pw = Math.max(1, Math.round(cols * cellW * settledDpr));
    const ph = Math.max(1, Math.round(rows * cellH * settledDpr));
    if (settledCanvas.width !== pw || settledCanvas.height !== ph) {
      settledCanvas.width = pw;
      settledCanvas.height = ph;
    }
    sctx.setTransform(settledDpr, 0, 0, settledDpr, 0, 0);
    sctx.clearRect(0, 0, cols * cellW, rows * cellH);
    sctx.font = `bold ${cellH * 1.1}px ${FONT}`;
    sctx.textBaseline = "top";
    for (let i = 0; i < staticCells.length; i++) staticCells[i].settled = false;
  }

  function build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    settledDpr = dpr;
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage = { x: 0, y: 0, w: W, h: H };
    if (!image) return;

    // Full-height borderless portrait centered cleanly between the left & right side messages
    const imgAspect = image.width / image.height;
    const availW = W >= 960 ? Math.max(360, stage.w - 390) : stage.w * 0.96;
    const availH = W >= 960 ? stage.h * 0.94 : stage.h * 0.68;
    const portraitH = Math.min(availH, availW / imgAspect);

    rows = clamp(Math.round(portraitH / CHAR_SIZE), 92, 205);
    cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
    cellH = portraitH / rows;
    cellW = cellH * CHAR_ASPECT;
    offsetX = stage.x + (stage.w - cols * cellW) / 2;
    offsetY = stage.y + (stage.h - rows * cellH) / 2;
    mouseRadius = Math.max(125, stage.h * 0.18);

    // Build open-eyes composite image: 98% original sakhi-photo.jpg + feathered open-eye ellipses
    const uw = Math.max(1, Math.round(cols * cellW));
    const uh = Math.max(1, Math.round(rows * cellH));
    const eyeList = settings.eyes || [];

    const openComposite = document.createElement("canvas");
    openComposite.width = uw;
    openComposite.height = uh;
    const ocCtx = openComposite.getContext("2d");
    ocCtx.imageSmoothingQuality = "high";
    ocCtx.drawImage(image, 0, 0, uw, uh);

    if (imageOpen && eyeList.length) {
      const eyePatch = document.createElement("canvas");
      eyePatch.width = uw;
      eyePatch.height = uh;
      const epCtx = eyePatch.getContext("2d");
      epCtx.imageSmoothingQuality = "high";
      epCtx.drawImage(imageOpen, 0, 0, uw, uh);
      epCtx.globalCompositeOperation = "destination-in";
      for (const e of eyeList) {
        const cx = e.x * uw, cy = e.y * uh, rx = (e.w * uw) * 0.62, ry = (e.h * uh) * 0.62;
        const g = epCtx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.35, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(0.7, "rgba(0,0,0,0.92)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        epCtx.fillStyle = g;
        epCtx.beginPath();
        epCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        epCtx.fill();
      }
      ocCtx.drawImage(eyePatch, 0, 0);
    }

    // Softly feathered / blurred outer border on photographic underlay
    softUnderlay = document.createElement("canvas");
    softUnderlay.width = uw;
    softUnderlay.height = uh;
    const uctx = softUnderlay.getContext("2d");
    uctx.imageSmoothingQuality = "high";
    uctx.drawImage(openComposite, 0, 0, uw, uh);
    uctx.globalCompositeOperation = "destination-in";
    const rad = uctx.createRadialGradient(uw * 0.5, uh * 0.48, Math.min(uw, uh) * 0.24, uw * 0.5, uh * 0.5, Math.max(uw, uh) * 0.54);
    rad.addColorStop(0, "rgba(0,0,0,1)");
    rad.addColorStop(0.68, "rgba(0,0,0,0.88)");
    rad.addColorStop(0.88, "rgba(0,0,0,0.35)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    uctx.fillStyle = rad;
    uctx.fillRect(0, 0, uw, uh);
    uctx.globalCompositeOperation = "source-over";

    // Pre-build feathered closed-eyes underlay & symbols from original sakhi-photo.jpg
    closedEyeUnderlay = document.createElement("canvas");
    closedEyeUnderlay.width = uw;
    closedEyeUnderlay.height = uh;
    const cuCtx = closedEyeUnderlay.getContext("2d");
    cuCtx.imageSmoothingQuality = "high";
    cuCtx.drawImage(image, 0, 0, uw, uh);
    cuCtx.globalCompositeOperation = "destination-in";
    for (const e of eyeList) {
      const cx = e.x * uw, cy = e.y * uh, rx = (e.w * uw) * 0.62, ry = (e.h * uh) * 0.62;
      const g = cuCtx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.35, cx, cy, Math.max(rx, ry));
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.7, "rgba(0,0,0,0.92)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      cuCtx.fillStyle = g;
      cuCtx.beginPath();
      cuCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      cuCtx.fill();
    }
    cuCtx.globalCompositeOperation = "source-over";

    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingQuality = "high";
    octx.drawImage(openComposite, 0, 0, cols, rows);
    const px = octx.getImageData(0, 0, cols, rows).data;

    // Also sample closed-eyes pixels for crisp closed-eye symbol layer
    const cOff = document.createElement("canvas");
    cOff.width = cols;
    cOff.height = rows;
    const coCtx = cOff.getContext("2d", { willReadFrequently: true });
    coCtx.imageSmoothingQuality = "high";
    coCtx.drawImage(image, 0, 0, cols, rows);
    const cpx = coCtx.getImageData(0, 0, cols, rows).data;

    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0, n = 0;
      for (let y = r - 1; y <= r + 1; y++) {
        for (let x = c - 2; x <= c + 2; x++) { sum += lumAt(x, y); n++; }
      }
      return sum / n;
    };

    const face = settings.face || { x: 0.48, y: 0.27, w: 0.16, h: 0.28 };
    const fcx = face.x * cols, fcy = face.y * rows;
    const allCells = [];
    staticCells = [];
    hairCells = [];
    shimmerPool = [];
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        if (px[i + 3] < 128) continue;

        const R = px[i], G = px[i + 1], B = px[i + 2];
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const lum = clamp(base + detail * 0.95, 0, 1);

        const cell = { c, r, R, G, B, lum, settled: false };
        const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
        const onBody = (settings.body || []).some((poly) => pointInPoly(c / cols, r / rows, poly));
        const hairWeight = fd > 1 && lum < 0.34 && !onBody
          ? clamp((fd - 1) * 1.35, 0, 1) * smooth(fcy - face.h * rows, rows * 0.72, r)
          : 0;

        cell.delay = 0.18 + clamp(fd / 3.2, 0, 1) * (REVEAL_SECONDS - 0.9) + hash(c, r) * 0.45;
        cell.seed = hash(r, c, 7);

        // Softly blurred / feathered outer border so the portrait melts into the starry backdrop
        const u = c / cols, v = r / rows;
        const edgeX = smooth(0, 0.11, Math.min(u, 1 - u));
        const edgeY = smooth(0, 0.09, Math.min(v, 1 - v));
        const radial = 1 - smooth(0.46, 0.68, Math.hypot((u - 0.5) * 1.05, (v - 0.48) * 1.05));
        cell.fade = clamp(edgeX * edgeY * (0.45 + 0.55 * radial), 0, 1);
        if (cell.fade < 0.03) continue;

        if (hairWeight > 0) {
          const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
          if (hash(strand, 4) > 0.72) {
            cell.hair = hairWeight;
            cell.sPhase = hash(strand, 1) * 6.283;
            cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
            cell.windSide = smooth(face.x - 0.08, face.x + 0.32, c / cols);
            cell.sAmp = (0.65 + hash(strand, 3) * 0.8) * (0.35 + 0.65 * cell.windSide);
          }
        }

        allCells.push(cell);
        grid[r][c] = cell;
      }
    }

    const sorted = allCells.map((k) => k.lum).sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.015)] || 0;
    const hi = sorted[Math.floor(sorted.length * 0.985)] || 1;
    for (let i = 0; i < allCells.length; i++) {
      const cell = allCells[i];
      cell.lum = clamp((cell.lum - lo) / (hi - lo || 1), 0, 1);
      const n = clamp((cell.lum - 0.01) / 0.98, 0, 1);
      const ink = 0.08 + 0.92 * Math.pow(n, 0.9);
      cell.ink = ink;
      cell.ch = RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];

      const grey = (cell.R + cell.G + cell.B) / 3, sat = 1.46;
      let r = grey + (cell.R - grey) * sat + 6;
      let g = grey + (cell.G - grey) * sat + 2;
      let b = grey + (cell.B - grey) * sat + 4;
      const m = Math.max(r, g, b, 1);
      const value = 48 + ink * 207;
      r = clamp((r / m) * value, 0, 255) | 0;
      g = clamp((g / m) * value, 0, 255) | 0;
      b = clamp((b / m) * value, 0, 255) | 0;
      cell.color = `rgb(${r},${g},${b})`;

      if (cell.hair) hairCells.push(cell);
      else staticCells.push(cell);
      if (ink > 0.64 && hash(cell.c, cell.r, 13) > 0.95) shimmerPool.push(cell);
    }

    bg.h = cellH * 3.0;
    bg.w = bg.h * CHAR_ASPECT;
    bg.cols = Math.ceil(stage.w / bg.w);
    bg.rows = Math.ceil(stage.h / bg.h);
    bg.skip = new Uint8Array(bg.cols * bg.rows);
    for (let r = 0; r < bg.rows; r++) {
      for (let c = 0; c < bg.cols; c++) {
        const gc = Math.floor((stage.x + (c + 0.5) * bg.w - offsetX) / cellW);
        const gr = Math.floor((stage.y + (r + 0.5) * bg.h - offsetY) / cellH);
        if (grid[gr] && grid[gr][gc]) bg.skip[r * bg.cols + c] = 1;
      }
    }

    if (!settledCanvas) {
      settledCanvas = document.createElement("canvas");
      sctx = settledCanvas.getContext("2d");
    }
    resetSettledCanvas();

    // Build pre-rendered closed-eyes ASCII symbol patch for smooth zero-lag blinking
    if (!closedEyeSymbols) closedEyeSymbols = document.createElement("canvas");
    closedEyeSymbols.width = Math.max(1, Math.round(uw * settledDpr));
    closedEyeSymbols.height = Math.max(1, Math.round(uh * settledDpr));
    const csCtx = closedEyeSymbols.getContext("2d");
    csCtx.setTransform(settledDpr, 0, 0, settledDpr, 0, 0);
    csCtx.clearRect(0, 0, uw, uh);
    csCtx.font = `bold ${cellH * 1.1}px ${FONT}`;
    csCtx.textBaseline = "top";
    const cLumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * cpx[j] + 0.587 * cpx[j + 1] + 0.114 * cpx[j + 2]) / 255;
    };
    const cMean = (c, r) => {
      let s = 0, n = 0;
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 2; x <= c + 2; x++) { s += cLumAt(x, y); n++; }
      return s / n;
    };
    for (const e of eyeList) {
      const rMin = Math.max(0, Math.floor((e.y - e.h * 0.65) * rows));
      const rMax = Math.min(rows - 1, Math.ceil((e.y + e.h * 0.65) * rows));
      const cMin = Math.max(0, Math.floor((e.x - e.w * 0.65) * cols));
      const cMax = Math.min(cols - 1, Math.ceil((e.x + e.w * 0.65) * cols));
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const dist = Math.hypot((c / cols - e.x) / (e.w * 0.62), (r / rows - e.y) / (e.h * 0.62));
          if (dist >= 1) continue;
          const j = (r * cols + c) * 4;
          const R = cpx[j], G = cpx[j + 1], B = cpx[j + 2];
          const base = cLumAt(c, r);
          const lum = clamp(base + (base - cMean(c, r)) * 0.95, 0, 1);
          const norm = clamp((clamp((lum - lo) / (hi - lo || 1), 0, 1) - 0.01) / 0.98, 0, 1);
          const ink = 0.08 + 0.92 * Math.pow(norm, 0.9);
          const ch = RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];
          const grey = (R + G + B) / 3, sat = 1.46;
          let cr = grey + (R - grey) * sat + 6, cg = grey + (G - grey) * sat + 2, cb = grey + (B - grey) * sat + 4;
          const m = Math.max(cr, cg, cb, 1), val = 48 + ink * 207;
          csCtx.fillStyle = `rgb(${clamp((cr / m) * val, 0, 255) | 0},${clamp((cg / m) * val, 0, 255) | 0},${clamp((cb / m) * val, 0, 255) | 0})`;
          csCtx.globalAlpha = 0.9 * (1 - smooth(0.45, 1, dist));
          csCtx.fillText(ch, c * cellW, r * cellH);
        }
      }
    }
    csCtx.globalAlpha = 1;
  }

  // Natural human blink amount: 0 = open, 1 = closed.
  // Normal blink ~0.38s smooth ease-in-out every ~4.4s (with occasional natural double-blink).
  function blinkAmount(t) {
    const period = 4.4;
    const n = Math.floor(t / period);
    const local = t - n * period - (0.6 + hash(n, 3) * 1.4);
    const one = (x) => (x > 0 && x < 0.38 ? Math.pow(Math.sin((x / 0.38) * Math.PI), 1.35) : 0);
    return Math.max(one(local), hash(n, 9) > 0.76 ? one(local - 0.48) : 0);
  }

  function drawBackdrop(t, motion) {
    const S = stage;
    ctx.font = `${bg.h * 0.95}px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgb(205,190,220)";
    const tm = t * motion;
    const fade = smooth(0, 1.4, t);
    for (let r = 0; r < bg.rows; r++) {
      for (let c = 0; c < bg.cols; c++) {
        if (bg.skip[r * bg.cols + c]) continue;
        const n = Math.sin(c * 0.09 + tm * 0.35) + Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) +
                  Math.sin((c + r) * 0.05 + tm * 0.2);
        const v = (n + 3) / 6;
        const u = c / bg.cols, w = r / bg.rows;
        const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.2, 2)) * (1 - w * 0.5);
        const level = v * (0.35 + beam * 0.9);
        if (level < 0.28) continue;
        ctx.globalAlpha = fade * clamp((level - 0.28) * 0.85, 0, 0.35);
        ctx.fillText(BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)], S.x + c * bg.w, S.y + r * bg.h);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255,235,245,0.34)";
    for (const d of dust) {
      const x = S.x + ((d.x + t * 0.004 * d.s) % 1) * S.w;
      const y = S.y + ((d.y - t * 0.006 * d.s + 1) % 1) * S.h + Math.sin(t * 0.5 + d.p) * 8;
      ctx.fillRect(x, y, d.s * 1.8, d.s * 1.8);
    }
  }

  function drawMagicCursor(dt) {
    // Smooth cursor follower + pooled starlight comet trail
    const dx = mouse.x - mouse.sx;
    const dy = mouse.y - mouse.sy;
    mouse.sx += dx * 0.22;
    mouse.sy += dy * 0.22;
    mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.08;

    const speed = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py);
    if (mouse.active && speed > 2) {
      const count = Math.min(3, 1 + Math.floor(speed / 18));
      for (let i = 0; i < count; i++) {
        spawnMagicParticle(
          mouse.sx + (Math.random() - 0.5) * 6,
          mouse.sy + (Math.random() - 0.5) * 6,
          mouse.x - mouse.px,
          mouse.y - mouse.py
        );
      }
    }
    mouse.px = mouse.x;
    mouse.py = mouse.y;

    // Soft glowing wand aura around cursor
    if (mouse.presence > 0.02) {
      const r = 95 * mouse.presence;
      const halo = ctx.createRadialGradient(mouse.sx, mouse.sy, 0, mouse.sx, mouse.sy, r);
      halo.addColorStop(0, `rgba(255, 225, 240, ${0.26 * mouse.presence})`);
      halo.addColorStop(0.45, `rgba(255, 126, 182, ${0.12 * mouse.presence})`);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(mouse.sx - r, mouse.sy - r, r * 2, r * 2);
    }

    // Update & render pooled magic particles (zero GC allocations)
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < MAGIC_POOL_SIZE; i++) {
      const p = magicPool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.rot += p.vrot;
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = p.color;
      if (p.kind === 0) {
        ctx.font = `${p.size}px ${FONT}`;
        ctx.fillText("✦", 0, 0);
      } else if (p.kind === 1) {
        ctx.font = `${p.size * 0.95}px ${FONT}`;
        ctx.fillText("♡", 0, 0);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBirthdaySparkles(t) {
    const S = stage;
    ctx.save();
    ctx.textBaseline = "middle";
    for (const fl of floaters) {
      const x = S.x + ((fl.x + Math.sin(t * fl.sway + fl.phase) * 0.02 + 1) % 1) * S.w;
      const y = S.y + ((fl.y - t * fl.speed + 10) % 1) * S.h;
      const alpha = 0.24 + 0.24 * Math.sin(t * 2.0 + fl.phase);
      ctx.font = `${fl.size}px ${FONT}`;
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.fillStyle = fl.ch === "♡" || fl.ch === "✿" ? "#ff8ec7" : "#ffd166";
      ctx.fillText(fl.ch, x, y);
    }
    ctx.restore();
  }

  let lastFrameMs = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastFrameMs) / 1000);
    lastFrameMs = now;

    const W = window.innerWidth, H = window.innerHeight;
    if (!revealActive || !settledCanvas) {
      ctx.fillStyle = "#06040b";
      ctx.fillRect(0, 0, W, H);
      return;
    }

    const t = (now - startTime) / 1000;
    const motion = reduceMotion ? 0.2 : 1;

    ctx.fillStyle = "#06040b";
    ctx.fillRect(0, 0, W, H);

    drawBackdrop(t, motion);

    const frameW = cols * cellW;
    const frameH = rows * cellH;
    const breathe = Math.sin(t * 1.25) * motion;

    // Soft glowing aura behind the full-frame symbol portrait
    const aura = ctx.createRadialGradient(
      offsetX + frameW * 0.5, offsetY + frameH * 0.5, frameH * 0.15,
      offsetX + frameW * 0.5, offsetY + frameH * 0.5, Math.max(frameW, frameH) * 0.65
    );
    aura.addColorStop(0, "rgba(255, 126, 182, 0.24)");
    aura.addColorStop(0.6, "rgba(255, 209, 102, 0.08)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(offsetX - 80, offsetY - 80, frameW + 160, frameH + 160);

    // Borderless full-screen portrait: soft blurred edges melting naturally into the starry backdrop
    if (softUnderlay) {
      const underAlpha = 0.54 * smooth(0.3, REVEAL_SECONDS + 0.4, t);
      if (underAlpha > 0.005) {
        ctx.globalAlpha = underAlpha;
        ctx.drawImage(softUnderlay, offsetX, offsetY, frameW, frameH);
        ctx.globalAlpha = 1;
      }
    }

    // Stamp settled tiny symbols onto offscreen settledCanvas ONCE (preserving cell.fade blur at edges)
    let sLastStyle = "";
    const scrambling = [];
    for (let i = 0; i < staticCells.length; i++) {
      const cell = staticCells[i];
      if (cell.settled) continue;
      const p = (t - cell.delay) / 0.6;
      if (p <= 0) continue;
      if (p >= 1) {
        cell.settled = true;
        const alpha = (0.9 * cell.fade).toFixed(2);
        const st = cell.color + alpha;
        if (st !== sLastStyle) {
          sctx.fillStyle = cell.color;
          sctx.globalAlpha = Number(alpha);
          sLastStyle = st;
        }
        sctx.fillText(cell.ch, cell.c * cellW, cell.r * cellH);
      } else {
        scrambling.push(cell, p);
      }
    }

    // Draw all settled fine symbols in one GPU drawImage with gentle breathing
    ctx.save();
    ctx.translate(offsetX + frameW * 0.5, offsetY + frameH);
    ctx.scale(1 + 0.003 * breathe, 1 - 0.004 * breathe);
    ctx.translate(-(offsetX + frameW * 0.5), -(offsetY + frameH));
    ctx.drawImage(settledCanvas, offsetX, offsetY, frameW, frameH);

    // Smooth natural eye blinking: gently glides upper eyelid down to Sakhi's real closed eyes
    const eyeList = settings.eyes || [];
    const blink = t > REVEAL_SECONDS + 0.35 && imageOpen && eyeList.length ? blinkAmount(t - REVEAL_SECONDS) : 0;
    if (blink > 0.01 && closedEyeUnderlay && closedEyeSymbols) {
      const wipe = clamp(blink * 1.15, 0, 1);
      const blinkAlpha = smooth(0, 0.25, blink);
      for (const e of eyeList) {
        const ex = offsetX + (e.x - e.w * 0.65) * frameW;
        const ey = offsetY + (e.y - e.h * 0.65) * frameH;
        const ew = e.w * 1.3 * frameW;
        const eh = e.h * 1.3 * frameH;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ex, ey, ew, eh * wipe);
        ctx.clip();
        ctx.globalAlpha = 0.72 * blinkAlpha;
        ctx.drawImage(closedEyeUnderlay, offsetX, offsetY, frameW, frameH);
        ctx.globalAlpha = 0.92 * blinkAlpha;
        ctx.drawImage(closedEyeSymbols, offsetX, offsetY, frameW, frameH);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Draw actively scrambling reveal symbols
    if (scrambling.length) {
      ctx.font = `bold ${cellH * 1.1}px ${FONT}`;
      ctx.textBaseline = "top";
      let lastStyle = "";
      for (let i = 0; i < scrambling.length; i += 2) {
        const cell = scrambling[i], p = scrambling[i + 1];
        const ch = SCRAMBLE[(Math.floor(t * 28 + cell.seed * 100)) % SCRAMBLE.length];
        if (cell.color !== lastStyle) {
          ctx.fillStyle = cell.color; lastStyle = cell.color;
        }
        ctx.globalAlpha = 0.9 * cell.fade * p;
        ctx.fillText(ch, offsetX + cell.c * cellW, offsetY + cell.r * cellH);
      }
      ctx.globalAlpha = 1;
    }

    // Dynamic wind-swaying hair strands
    const wind = settings.wind || { x: 0.9, y: -0.18 };
    ctx.font = `bold ${cellH * 1.1}px ${FONT}`;
    ctx.textBaseline = "top";
    let hLastStyle = "";
    for (let i = 0; i < hairCells.length; i++) {
      const cell = hairCells[i];
      const p = (t - cell.delay) / 0.6;
      if (p <= 0) continue;
      let ch = cell.ch, alpha = 0.9 * cell.fade;
      if (p < 1) {
        alpha *= p;
        ch = SCRAMBLE[(Math.floor(t * 28 + cell.seed * 100)) % SCRAMBLE.length];
      }
      const w = cell.hair * motion * cell.sAmp;
      const gust = Math.pow(0.5 + 0.5 * Math.sin(t * cell.sSpeed + cell.sPhase - cell.r * 0.09), 2);
      const flutter = Math.sin(t * cell.sSpeed * 3.1 + cell.r * 0.35 + cell.sPhase * 2) * 0.25;
      const x = offsetX + cell.c * cellW + (wind.x * gust * 2.3 + flutter) * w * cellW;
      const y = offsetY + cell.r * cellH + (wind.y * gust * 2.3) * w * cellH * 0.6;
      const aStr = alpha.toFixed(2);
      if (cell.color + aStr !== hLastStyle) {
        ctx.fillStyle = cell.color; ctx.globalAlpha = Number(aStr); hLastStyle = cell.color + aStr;
      }
      ctx.fillText(ch, x, y);
    }
    ctx.globalAlpha = 1;

    // Twinkling golden/white shimmer on bright symbols + near cursor magic
    const twinkleTick = Math.floor(t * 5);
    ctx.fillStyle = "#fff8fd";
    for (let i = 0; i < shimmerPool.length; i++) {
      const cell = shimmerPool[i];
      if (t < cell.delay + 0.6) continue;
      const cx = offsetX + cell.c * cellW;
      const cy = offsetY + cell.r * cellH;
      const nearMouse = mouse.presence > 0.05 && Math.hypot(cx - mouse.sx, cy - mouse.sy) < 90;
      if (nearMouse || hash(cell.c, cell.r, twinkleTick) > 0.85) {
        ctx.globalAlpha = (nearMouse ? 0.85 : 0.65) * cell.fade;
        ctx.fillText(cell.ch, cx, cy);
      }
    }
    ctx.globalAlpha = 1;

    // Expanding starlight ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      const age = t - rp.t;
      if (age > 1.8) { ripples.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 18 + age * 260, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 200, 230, ${(1 - age / 1.8) * 0.6})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Soft cinema edge vignette so the full-screen portrait borders look smoothly blurred
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.66);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(0.7, "rgba(6,4,11,0.22)");
    vig.addColorStop(1, "rgba(6,4,11,0.78)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    drawBirthdaySparkles(t);
    drawMagicCursor(dt);
  }

  function loadSingleBuiltin() {
    if (!window.BUILTIN_PORTRAIT_SRC) return;
    let loaded = 0;
    const onDone = () => {
      loaded += 1;
      if (loaded >= (window.BUILTIN_PORTRAIT_OPEN_SRC ? 2 : 1)) {
        settings = window.BUILTIN_PORTRAIT_SETTINGS || settings;
        build();
      }
    };
    const imgClosed = new Image();
    imgClosed.onload = () => { image = imgClosed; onDone(); };
    imgClosed.src = window.BUILTIN_PORTRAIT_SRC;

    if (window.BUILTIN_PORTRAIT_OPEN_SRC) {
      const imgOpen = new Image();
      imgOpen.onload = () => { imageOpen = imgOpen; onDone(); };
      imgOpen.src = window.BUILTIN_PORTRAIT_OPEN_SRC;
    }
  }

  window.addEventListener("pointermove", (e) => {
    if (!mouse.active && mouse.presence < 0.05) {
      mouse.sx = e.clientX; mouse.sy = e.clientY;
      mouse.px = e.clientX; mouse.py = e.clientY;
    }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("blur", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest("#celebration, #music-pill")) return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
    ripples.push({ x: e.clientX, y: e.clientY, t: (performance.now() - startTime) / 1000 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      spawnMagicParticle(e.clientX, e.clientY, Math.cos(a) * 16, Math.sin(a) * 16);
    }
    window.dispatchEvent(new CustomEvent("ascii-ripple", { detail: { x: e.clientX, y: e.clientY } }));
  });

  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 150); });

  window.ASCII_PORTRAIT = {
    startReveal: () => {
      revealActive = true;
      startTime = performance.now();
      resetSettledCanvas();
    },
    pause: () => { revealActive = false; },
  };

  build();
  loadSingleBuiltin();
  requestAnimationFrame(frame);
})();
