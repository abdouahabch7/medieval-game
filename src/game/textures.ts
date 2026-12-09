import * as THREE from 'three';

export interface ProceduralTextureSet {
  flagstoneMap: THREE.CanvasTexture;
  flagstoneNormal: THREE.CanvasTexture;
  flagstoneRoughness: THREE.CanvasTexture;
  ashlarMap: THREE.CanvasTexture;
  ashlarNormal: THREE.CanvasTexture;
  terracottaMap: THREE.CanvasTexture;
  terracottaNormal: THREE.CanvasTexture;
  oakMap: THREE.CanvasTexture;
  oakNormal: THREE.CanvasTexture;
  linenMap: THREE.CanvasTexture;
  linenNormal: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  leatherNormal: THREE.CanvasTexture;
  meadowMap: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  damascusMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const hash = (ix: number, iy: number) => {
    let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2D(x: number, y: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

function heightToNormalCanvas(
  height: Float32Array,
  width: number,
  heightPx: number,
  strength: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, heightPx);
  const data = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % width) + width) % width;
    const wy = ((y % heightPx) + heightPx) % heightPx;
    return height[wy * width + wx];
  };

  for (let y = 0; y < heightPx; y++) {
    for (let x = 0; x < width; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * width + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const anisotropy = Math.max(1, Math.min(maxAnisotropy, 8));
  const rand = seededRand(1349);

  // 1. Flagstone Albedo + Heightfield -> Tangent Normal + Roughness (512x512)
  const flagSize = 512;
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = flagSize;
  flagCanvas.height = flagSize;
  const fCtx = flagCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = flagSize;
  roughCanvas.height = flagSize;
  const rCtx = roughCanvas.getContext('2d')!;

  const flagHeight = new Float32Array(flagSize * flagSize);

  // Mortar base
  fCtx.fillStyle = '#756857';
  fCtx.fillRect(0, 0, flagSize, flagSize);
  rCtx.fillStyle = '#ebebeb';
  rCtx.fillRect(0, 0, flagSize, flagSize);

  const stoneRects: Array<{ x: number; y: number; w: number; h: number; baseH: number; tone: number }> = [];
  const rows = 8;
  const rowH = flagSize / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * 52;
    let x = -offset;
    while (x < flagSize) {
      const w = flagSize / cols + (rand() - 0.5) * 28;
      const gap = 6;
      const rx = x + gap * 0.5;
      const ry = r * rowH + gap * 0.5;
      const rw = Math.max(10, w - gap);
      const rh = rowH - gap;
      const tone = (rand() - 0.5) * 28;
      const baseH = 0.65 + rand() * 0.25;
      stoneRects.push({ x: rx, y: ry, w: rw, h: rh, baseH, tone });

      const shade = 204 + Math.floor(tone);
      const warmR = Math.min(255, shade + 18);
      const warmG = Math.min(255, shade + 5);
      const warmB = Math.max(0, shade - 18);
      fCtx.fillStyle = `rgb(${warmR},${warmG},${warmB})`;
      fCtx.fillRect(rx, ry, rw, rh);

      // Subtle bevel highlight & shadow on stone edges
      fCtx.fillStyle = 'rgba(255,248,232,0.22)';
      fCtx.fillRect(rx, ry, rw, 2);
      fCtx.fillRect(rx, ry, 2, rh);
      fCtx.fillStyle = 'rgba(48,36,24,0.25)';
      fCtx.fillRect(rx, ry + rh - 2, rw, 2);
      fCtx.fillRect(rx + rw - 2, ry, 2, rh);

      const roughVal = 175 + Math.floor((rand() - 0.5) * 35);
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(rx, ry, rw, rh);

      // Subtle hairline crack
      if (rand() > 0.62) {
        fCtx.strokeStyle = 'rgba(66,54,40,0.32)';
        fCtx.lineWidth = 1;
        fCtx.beginPath();
        const cx = rx + rw * (0.2 + rand() * 0.6);
        const cy = ry + rh * (0.2 + rand() * 0.3);
        fCtx.moveTo(cx, cy);
        fCtx.lineTo(cx + (rand() - 0.5) * 24, cy + rh * 0.35);
        fCtx.stroke();
      }

      // Mossy tufts along seams
      if (rand() > 0.52) {
        fCtx.fillStyle = 'rgba(84, 112, 68, 0.42)';
        fCtx.beginPath();
        fCtx.arc(rx + 2, ry + rh * rand(), 3 + rand() * 6, 0, Math.PI * 2);
        fCtx.fill();
      }

      x += w;
    }
  }

  // Populate stone heightfield with beveled edges + mineral grain
  for (let py = 0; py < flagSize; py++) {
    for (let px = 0; px < flagSize; px++) {
      const grain = fbm2D(px * 0.08, py * 0.08, 41, 3);
      let h = 0.14 + grain * 0.12;
      for (let i = 0; i < stoneRects.length; i++) {
        const sr = stoneRects[i];
        const dx = Math.min(px - sr.x, sr.x + sr.w - px);
        const dy = Math.min(py - sr.y, sr.y + sr.h - py);
        if (dx >= 0 && dy >= 0) {
          const edgeDist = Math.min(dx, dy);
          const bevel = Math.min(1, edgeDist / 5);
          h = sr.baseH * (0.55 + 0.45 * bevel) + (grain - 0.5) * 0.16;
          break;
        }
      }
      flagHeight[py * flagSize + px] = h;
    }
  }

  // Fine mineral pitting on flagstone albedo
  for (let i = 0; i < 3600; i++) {
    const px = rand() * flagSize;
    const py = rand() * flagSize;
    fCtx.fillStyle = rand() > 0.5 ? 'rgba(255,248,232,0.09)' : 'rgba(65,52,38,0.10)';
    fCtx.fillRect(px, py, 2, 2);
  }

  const flagstoneMap = configureColorTexture(flagCanvas, 6, 6, anisotropy);
  const flagstoneNormal = configureDataTexture(
    heightToNormalCanvas(flagHeight, flagSize, flagSize, 3.2),
    6,
    6,
    anisotropy,
  );
  const flagstoneRoughness = configureDataTexture(roughCanvas, 6, 6, anisotropy);

  // 2. Dressed Ashlar Limestone Wall + Normal Map (512x512)
  const ashSize = 512;
  const ashCanvas = document.createElement('canvas');
  ashCanvas.width = ashSize;
  ashCanvas.height = ashSize;
  const aCtx = ashCanvas.getContext('2d')!;
  const ashHeight = new Float32Array(ashSize * ashSize);

  aCtx.fillStyle = '#9c8c77';
  aCtx.fillRect(0, 0, ashSize, ashSize);
  const ashRows = 8;
  const ashH = ashSize / ashRows;
  const ashBlocks: Array<{ x: number; y: number; w: number; h: number; hVal: number }> = [];
  for (let r = 0; r < ashRows; r++) {
    const offset = (r % 2) * 64;
    for (let c = -1; c < 5; c++) {
      const bx = c * 128 + offset + 2;
      const by = r * ashH + 2;
      const bw = 124;
      const bh = ashH - 4;
      const v = 216 + Math.floor((rand() - 0.5) * 24);
      aCtx.fillStyle = `rgb(${v + 12}, ${v + 3}, ${v - 16})`;
      aCtx.fillRect(bx, by, bw, bh);
      // Warm sun top bevel & cool underside
      aCtx.fillStyle = 'rgba(255,250,236,0.22)';
      aCtx.fillRect(bx, by, bw, 2);
      aCtx.fillStyle = 'rgba(58,48,36,0.22)';
      aCtx.fillRect(bx, by + bh - 2, bw, 2);
      ashBlocks.push({ x: bx, y: by, w: bw, h: bh, hVal: 0.72 + rand() * 0.18 });
    }
  }
  for (let py = 0; py < ashSize; py++) {
    for (let px = 0; px < ashSize; px++) {
      const g = fbm2D(px * 0.09, py * 0.09, 77, 2);
      let h = 0.18 + g * 0.08;
      for (let i = 0; i < ashBlocks.length; i++) {
        const b = ashBlocks[i];
        const dx = Math.min(px - b.x, b.x + b.w - px);
        const dy = Math.min(py - b.y, b.y + b.h - py);
        if (dx >= 0 && dy >= 0) {
          const edge = Math.min(1, Math.min(dx, dy) / 4);
          h = b.hVal * (0.65 + 0.35 * edge) + (g - 0.5) * 0.12;
          break;
        }
      }
      ashHeight[py * ashSize + px] = h;
    }
  }
  for (let i = 0; i < 2400; i++) {
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(85,72,56,0.09)';
    aCtx.fillRect(rand() * ashSize, rand() * ashSize, 2, 2);
  }
  const ashlarMap = configureColorTexture(ashCanvas, 2, 2, anisotropy);
  const ashlarNormal = configureDataTexture(
    heightToNormalCanvas(ashHeight, ashSize, ashSize, 2.8),
    2,
    2,
    anisotropy,
  );

  // 3. Curved Terracotta Barrel Roof Tiles + Normal Map (256x256)
  const terraSize = 256;
  const terraCanvas = document.createElement('canvas');
  terraCanvas.width = terraSize;
  terraCanvas.height = terraSize;
  const tCtx = terraCanvas.getContext('2d')!;
  const terraHeight = new Float32Array(terraSize * terraSize);

  tCtx.fillStyle = '#733522';
  tCtx.fillRect(0, 0, terraSize, terraSize);
  const tileCols = 16;
  const tileRows = 8;
  const tileW = terraSize / tileCols;
  const tileH = terraSize / tileRows;
  for (let y = 0; y < tileRows; y++) {
    for (let x = 0; x < tileCols; x++) {
      const r = 168 + Math.floor((rand() - 0.5) * 30);
      const g = 84 + Math.floor((rand() - 0.5) * 20);
      const b = 56 + Math.floor((rand() - 0.5) * 14);
      const grad = tCtx.createLinearGradient(x * tileW, 0, (x + 1) * tileW, 0);
      grad.addColorStop(0, `rgb(${Math.max(0, r - 28)},${Math.max(0, g - 18)},${Math.max(0, b - 14)})`);
      grad.addColorStop(0.5, `rgb(${Math.min(255, r + 14)},${Math.min(255, g + 8)},${b})`);
      grad.addColorStop(1, `rgb(${Math.max(0, r - 32)},${Math.max(0, g - 20)},${Math.max(0, b - 16)})`);
      tCtx.fillStyle = grad;
      tCtx.fillRect(x * tileW + 0.5, y * tileH + 0.5, tileW - 1, tileH - 2);
      tCtx.fillStyle = 'rgba(34,14,8,0.34)';
      tCtx.fillRect(x * tileW, (y + 1) * tileH - 3, tileW, 3);
    }
  }
  for (let py = 0; py < terraSize; py++) {
    const rowFrac = (py % tileH) / tileH;
    const lip = rowFrac > 0.88 ? 0.15 : 0.4 + 0.5 * (1 - rowFrac);
    for (let px = 0; px < terraSize; px++) {
      const colFrac = (px % tileW) / tileW;
      const barrel = Math.sin(colFrac * Math.PI);
      terraHeight[py * terraSize + px] = barrel * lip;
    }
  }
  const terracottaMap = configureColorTexture(terraCanvas, 4, 2, anisotropy);
  const terracottaNormal = configureDataTexture(
    heightToNormalCanvas(terraHeight, terraSize, terraSize, 3.0),
    4,
    2,
    anisotropy,
  );

  // 4. Oak Wood Grain + Normal Map (256x256)
  const oakSize = 256;
  const oakCanvas = document.createElement('canvas');
  oakCanvas.width = oakSize;
  oakCanvas.height = oakSize;
  const oCtx = oakCanvas.getContext('2d')!;
  const oakHeight = new Float32Array(oakSize * oakSize);
  oCtx.fillStyle = '#6c4d33';
  oCtx.fillRect(0, 0, oakSize, oakSize);

  for (let i = 0; i < 160; i++) {
    const y = rand() * oakSize;
    oCtx.strokeStyle = rand() > 0.5 ? 'rgba(42,26,15,0.34)' : 'rgba(150,112,74,0.24)';
    oCtx.lineWidth = 1 + rand() * 2;
    oCtx.beginPath();
    oCtx.moveTo(0, y);
    oCtx.bezierCurveTo(85, y + (rand() - 0.5) * 10, 170, y + (rand() - 0.5) * 10, oakSize, y);
    oCtx.stroke();
  }
  for (let py = 0; py < oakSize; py++) {
    for (let px = 0; px < oakSize; px++) {
      const ring = Math.sin(py * 0.32 + fbm2D(px * 0.04, py * 0.12, 99, 2) * 5.5) * 0.5 + 0.5;
      oakHeight[py * oakSize + px] = ring * 0.7;
    }
  }
  const oakMap = configureColorTexture(oakCanvas, 1, 1, anisotropy);
  const oakNormal = configureDataTexture(
    heightToNormalCanvas(oakHeight, oakSize, oakSize, 1.8),
    1,
    1,
    anisotropy,
  );

  // 5. Woven Linen Tabard + Normal Map (128x128)
  const linSize = 128;
  const linCanvas = document.createElement('canvas');
  linCanvas.width = linSize;
  linCanvas.height = linSize;
  const lCtx = linCanvas.getContext('2d')!;
  const linHeight = new Float32Array(linSize * linSize);
  lCtx.fillStyle = '#eae3d6';
  lCtx.fillRect(0, 0, linSize, linSize);
  for (let y = 0; y < linSize; y += 4) {
    lCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.09)';
    lCtx.fillRect(0, y, linSize, 2);
  }
  for (let x = 0; x < linSize; x += 4) {
    lCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.09)';
    lCtx.fillRect(x, 0, 2, linSize);
  }
  for (let py = 0; py < linSize; py++) {
    for (let px = 0; px < linSize; px++) {
      const warp = Math.sin(px * (Math.PI / 2)) * 0.25;
      const weft = Math.sin(py * (Math.PI / 2)) * 0.25;
      linHeight[py * linSize + px] = 0.5 + warp + weft;
    }
  }
  const linenMap = configureColorTexture(linCanvas, 3, 3, anisotropy);
  const linenNormal = configureDataTexture(
    heightToNormalCanvas(linHeight, linSize, linSize, 1.3),
    3,
    3,
    anisotropy,
  );

  // 6. Pebbled Saddle Leather + Normal Map (128x128)
  const leaSize = 128;
  const leaCanvas = document.createElement('canvas');
  leaCanvas.width = leaSize;
  leaCanvas.height = leaSize;
  const leCtx = leaCanvas.getContext('2d')!;
  const leaHeight = new Float32Array(leaSize * leaSize);
  leCtx.fillStyle = '#5a3d28';
  leCtx.fillRect(0, 0, leaSize, leaSize);
  for (let py = 0; py < leaSize; py++) {
    for (let px = 0; px < leaSize; px++) {
      const n = fbm2D(px * 0.28, py * 0.28, 311, 2);
      leaHeight[py * leaSize + px] = n;
      const shade = Math.round(70 + n * 48);
      leCtx.fillStyle = `rgb(${shade + 18}, ${shade - 4}, ${Math.max(12, shade - 22)})`;
      leCtx.fillRect(px, py, 1, 1);
    }
  }
  const leatherMap = configureColorTexture(leaCanvas, 2, 2, anisotropy);
  const leatherNormal = configureDataTexture(
    heightToNormalCanvas(leaHeight, leaSize, leaSize, 2.0),
    2,
    2,
    anisotropy,
  );

  // 7. Sun-Dappled Meadow Grass & Wildflowers (512x512)
  const meadowSize = 512;
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = meadowSize;
  meadowCanvas.height = meadowSize;
  const mCtx = meadowCanvas.getContext('2d')!;
  mCtx.fillStyle = '#6c7c4e';
  mCtx.fillRect(0, 0, meadowSize, meadowSize);
  for (let i = 0; i < 4200; i++) {
    const gx = rand() * meadowSize;
    const gy = rand() * meadowSize;
    const r = 92 + Math.floor((rand() - 0.5) * 32);
    const g = 116 + Math.floor((rand() - 0.5) * 32);
    const b = 68 + Math.floor((rand() - 0.5) * 20);
    mCtx.fillStyle = `rgba(${r},${g},${b},0.45)`;
    mCtx.fillRect(gx, gy, 4 + rand() * 8, 2 + rand() * 5);
  }
  for (let i = 0; i < 180; i++) {
    const fx = rand() * meadowSize;
    const fy = rand() * meadowSize;
    mCtx.fillStyle = rand() > 0.4 ? 'rgba(244,228,176,0.55)' : 'rgba(218,176,112,0.45)';
    mCtx.beginPath();
    mCtx.arc(fx, fy, 1.5 + rand() * 1.5, 0, Math.PI * 2);
    mCtx.fill();
  }
  const meadowMap = configureColorTexture(meadowCanvas, 12, 12, anisotropy);

  // 8. Brushed Steel Roughness (Linear) + Damascus Watered Blade Map
  const steelCanvas = document.createElement('canvas');
  steelCanvas.width = 256;
  steelCanvas.height = 256;
  const sCtx = steelCanvas.getContext('2d')!;
  sCtx.fillStyle = '#686868';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const y = rand() * 256;
    const v = 56 + Math.floor(rand() * 98);
    sCtx.strokeStyle = `rgb(${v},${v},${v})`;
    sCtx.lineWidth = 1;
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(256, y + (rand() - 0.5) * 3);
    sCtx.stroke();
  }
  const steelRoughness = configureDataTexture(steelCanvas, 1, 1, anisotropy);

  const damCanvas = document.createElement('canvas');
  damCanvas.width = 256;
  damCanvas.height = 256;
  const dCtx = damCanvas.getContext('2d')!;
  const damImg = dCtx.createImageData(256, 256);
  for (let py = 0; py < 256; py++) {
    for (let px = 0; px < 256; px++) {
      const wave = Math.sin(px * 0.14 + fbm2D(px * 0.05, py * 0.03, 503, 3) * 10);
      const tone = Math.round(215 + wave * 28);
      const idx = (py * 256 + px) * 4;
      damImg.data[idx] = Math.min(255, tone + 6);
      damImg.data[idx + 1] = Math.min(255, tone + 2);
      damImg.data[idx + 2] = Math.max(0, tone - 6);
      damImg.data[idx + 3] = 255;
    }
  }
  dCtx.putImageData(damImg, 0, 0);
  const damascusMap = configureColorTexture(damCanvas, 1, 2, anisotropy);

  // 9. Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(22, 16, 10, 0.74)');
  grad.addColorStop(0.55, 'rgba(22, 16, 10, 0.28)');
  grad.addColorStop(1, 'rgba(22, 16, 10, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  return {
    flagstoneMap,
    flagstoneNormal,
    flagstoneRoughness,
    ashlarMap,
    ashlarNormal,
    terracottaMap,
    terracottaNormal,
    oakMap,
    oakNormal,
    linenMap,
    linenNormal,
    leatherMap,
    leatherNormal,
    meadowMap,
    steelRoughness,
    damascusMap,
    contactShadowMap,
    dispose: () => {
      flagstoneMap.dispose();
      flagstoneNormal.dispose();
      flagstoneRoughness.dispose();
      ashlarMap.dispose();
      ashlarNormal.dispose();
      terracottaMap.dispose();
      terracottaNormal.dispose();
      oakMap.dispose();
      oakNormal.dispose();
      linenMap.dispose();
      linenNormal.dispose();
      leatherMap.dispose();
      leatherNormal.dispose();
      meadowMap.dispose();
      steelRoughness.dispose();
      damascusMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
