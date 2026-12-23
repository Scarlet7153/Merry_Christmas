import * as THREE from 'three';

export interface PBRTextureSet {
  map?: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface ChristmasPBRTextures {
  snow: PBRTextureSet;
  stone: PBRTextureSet;
  bark: PBRTextureSet;
  pine: PBRTextureSet;
  gold: PBRTextureSet;
  velvet: PBRTextureSet;
  cobble: PBRTextureSet;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

/**
 * Deterministic snowy alpine terrain heightfield in WORLD coordinates.
 * Keeps the central village basin, alpine chalets, and camera foreground open & flat,
 * while raising towering snowy mountains behind the castle and outer valley ridges.
 */
export function sampleAlpineHeight(x: number, z: number): number {
  const frontSuppress = z > -1.5 ? Math.max(0, 1 - (z + 1.5) / 3.5) : 1;
  const excessX = Math.max(0, Math.abs(x) - 8.4);
  const excessBackZ = z < -11.6 ? -11.6 - z : 0;
  const excessFrontZ = z > 2 ? z - 2 : 0;
  const bowlDist = Math.hypot(excessX * 0.9, excessBackZ + excessFrontZ);
  const valleyFlatten = Math.max(0, Math.min(1, bowlDist / 6.5));

  const ridge = Math.abs(fbm2D(x * 0.14 + 5.2, z * 0.14 + 9.4, 4) - 0.5) * 2;
  const backRamp = z < -11.6 ? Math.min(1.5, (-z - 11.6) * 0.14) : 0;
  const sideWalls = z < -2 ? Math.max(0, (Math.abs(x) - 9.2) * 0.22) : 0;
  const microDrift = (fbm2D(x * 0.45, z * 0.45, 2) - 0.5) * 0.18;

  return (
    frontSuppress * valleyFlatten * (ridge * 4.4 + backRamp * 3.8 + sideWalls) +
    microDrift * (0.14 + 0.22 * frontSuppress)
  );
}

function makeCanvasTexture(
  size: number,
  repeat: number,
  isSRGB: boolean,
  painter: (data: Uint8ClampedArray, size: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx && typeof ctx.createImageData === 'function') {
    const img = ctx.createImageData(size, size);
    painter(img.data, size);
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const PBR_TEXTURE_SIZE = 128;

function createSnowTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const map = makeCanvasTexture(size, 6, true, (data) => {
    const rand = mulberry32(101);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = fbm2D((x / size) * 10, (y / size) * 10, 3);
        const glint = rand() > 0.965 ? 18 : 0;
        const idx = (y * size + x) * 4;
        data[idx] = Math.min(255, Math.floor(224 + n * 28 + glint));
        data[idx + 1] = Math.min(255, Math.floor(232 + n * 21 + glint));
        data[idx + 2] = Math.min(255, Math.floor(245 + n * 10 + glint));
        data[idx + 3] = 255;
      }
    }
  });

  const bumpMap = makeCanvasTexture(size, 6, false, (data) => {
    const rand = mulberry32(102);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = fbm2D((x / size) * 14, (y / size) * 14, 3);
        const crystal = (rand() - 0.5) * 32;
        const v = Math.max(0, Math.min(255, Math.floor(n * 215 + crystal)));
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
  });

  const roughnessMap = makeCanvasTexture(size, 6, false, (data) => {
    const rand = mulberry32(103);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = fbm2D((x / size) * 16, (y / size) * 16, 2);
        const sparkle = rand() > 0.95 ? 45 : Math.floor(145 + n * 85);
        const idx = (y * size + x) * 4;
        data[idx] = sparkle;
        data[idx + 1] = sparkle;
        data[idx + 2] = sparkle;
        data[idx + 3] = 255;
      }
    }
  });

  return { map, bumpMap, roughnessMap };
}

function createStoneTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const rows = 8;
  const cols = 4;

  const paintStone = (
    data: Uint8ClampedArray,
    mode: 'color' | 'bump' | 'rough'
  ) => {
    for (let y = 0; y < size; y++) {
      const row = Math.floor((y / size) * rows);
      const rowY = ((y / size) * rows) % 1;
      const offset = row % 2 === 0 ? 0 : 0.5;

      for (let x = 0; x < size; x++) {
        const colCoord = ((x / size) * cols + offset) % cols;
        const col = Math.floor(colCoord);
        const colX = colCoord % 1;

        const isMortar = rowY < 0.09 || colX < 0.06;
        const blockHash = hash2D(col + row * 17, row * 31);
        const grain = fbm2D((x / size) * 18, (y / size) * 18, 3);
        const idx = (y * size + x) * 4;

        if (mode === 'color') {
          if (isMortar) {
            data[idx] = 52;
            data[idx + 1] = 58;
            data[idx + 2] = 68;
          } else {
            const base = 76 + blockHash * 36 + grain * 26;
            data[idx] = Math.floor(base * 0.95);
            data[idx + 1] = Math.floor(base * 0.98);
            data[idx + 2] = Math.floor(base * 1.08);
          }
        } else if (mode === 'bump') {
          const val = isMortar ? 45 : Math.floor(145 + blockHash * 45 + grain * 55);
          data[idx] = val;
          data[idx + 1] = val;
          data[idx + 2] = val;
        } else {
          const val = isMortar ? 240 : Math.floor(175 + grain * 60);
          data[idx] = val;
          data[idx + 1] = val;
          data[idx + 2] = val;
        }
        data[idx + 3] = 255;
      }
    }
  };

  return {
    map: makeCanvasTexture(size, 3, true, (d) => paintStone(d, 'color')),
    bumpMap: makeCanvasTexture(size, 3, false, (d) => paintStone(d, 'bump')),
    roughnessMap: makeCanvasTexture(size, 3, false, (d) => paintStone(d, 'rough')),
  };
}

function createBarkTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const paintBark = (
    data: Uint8ClampedArray,
    mode: 'color' | 'bump' | 'rough'
  ) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const streak = fbm2D((x / size) * 26, (y / size) * 4.5, 3);
        const fine = valueNoise2D((x / size) * 48, (y / size) * 12);
        const idx = (y * size + x) * 4;
        if (mode === 'color') {
          data[idx] = Math.floor(42 + streak * 44);
          data[idx + 1] = Math.floor(26 + streak * 28);
          data[idx + 2] = Math.floor(18 + streak * 18);
        } else if (mode === 'bump') {
          const v = Math.floor(60 + streak * 155 + fine * 35);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        } else {
          const v = Math.floor(195 + (1 - streak) * 55);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        }
        data[idx + 3] = 255;
      }
    }
  };

  return {
    map: makeCanvasTexture(size, 2, true, (d) => paintBark(d, 'color')),
    bumpMap: makeCanvasTexture(size, 2, false, (d) => paintBark(d, 'bump')),
    roughnessMap: makeCanvasTexture(size, 2, false, (d) => paintBark(d, 'rough')),
  };
}

function createPineTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const paintPine = (
    data: Uint8ClampedArray,
    mode: 'color' | 'bump' | 'rough'
  ) => {
    const rand = mulberry32(404);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const needle = fbm2D((x / size) * 34, (y / size) * 34, 3);
        const frost = rand() > 0.91 ? 0.35 : 0;
        const idx = (y * size + x) * 4;
        if (mode === 'color') {
          data[idx] = Math.floor(8 + needle * 22 + frost * 160);
          data[idx + 1] = Math.floor(44 + needle * 54 + frost * 145);
          data[idx + 2] = Math.floor(34 + needle * 42 + frost * 155);
        } else if (mode === 'bump') {
          const v = Math.floor(40 + needle * 195);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        } else {
          const v = Math.floor(165 + (1 - needle) * 70);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        }
        data[idx + 3] = 255;
      }
    }
  };

  return {
    map: makeCanvasTexture(size, 4, true, (d) => paintPine(d, 'color')),
    bumpMap: makeCanvasTexture(size, 4, false, (d) => paintPine(d, 'bump')),
    roughnessMap: makeCanvasTexture(size, 4, false, (d) => paintPine(d, 'rough')),
  };
}

function createGoldTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const paintBrushed = (data: Uint8ClampedArray, base: number, range: number) => {
    for (let y = 0; y < size; y++) {
      const py = (y / size) * Math.PI * 2;
      const rowNoise =
        0.5 +
        0.3 * Math.sin(py * 24 + 0.7) +
        0.2 * Math.cos(py * 61 + 1.9);
      for (let x = 0; x < size; x++) {
        const px = (x / size) * Math.PI * 2;
        const fine = 0.5 + 0.5 * Math.sin(px * 6 + Math.cos(py * 48) * 2.1);
        const v = Math.floor(base + (rowNoise * 0.7 + fine * 0.3) * range);
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
  };

  return {
    bumpMap: makeCanvasTexture(size, 2, false, (d) => paintBrushed(d, 90, 95)),
    roughnessMap: makeCanvasTexture(size, 2, false, (d) => paintBrushed(d, 42, 64)),
  };
}

function createVelvetTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const paintVelvet = (data: Uint8ClampedArray, base: number, range: number) => {
    const rand = mulberry32(707);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const weave = ((x % 4 === 0 ? 0.5 : 0) + (y % 4 === 0 ? 0.5 : 0)) * 0.4;
        const pile = fbm2D((x / size) * 28, (y / size) * 28, 2);
        const v = Math.floor(base + (pile * 0.6 + weave * 0.25 + rand() * 0.15) * range);
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
  };

  return {
    bumpMap: makeCanvasTexture(size, 4, false, (d) => paintVelvet(d, 70, 140)),
    roughnessMap: makeCanvasTexture(size, 4, false, (d) => paintVelvet(d, 170, 75)),
  };
}

function createCobbleTextures(): PBRTextureSet {
  const size = PBR_TEXTURE_SIZE;
  const paintCobble = (
    data: Uint8ClampedArray,
    mode: 'color' | 'bump' | 'rough'
  ) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * 10;
        const gy = (y / size) * 10;
        const cellX = Math.floor(gx);
        const cellY = Math.floor(gy);
        const fx = (gx % 1) - 0.5;
        const fy = (gy % 1) - 0.5;
        const dist = Math.hypot(fx, fy);
        const snowInCrevice = dist > 0.41;
        const stoneShade = hash2D(cellX, cellY);
        const idx = (y * size + x) * 4;

        if (mode === 'color') {
          if (snowInCrevice) {
            data[idx] = 212;
            data[idx + 1] = 224;
            data[idx + 2] = 240;
          } else {
            const b = 55 + stoneShade * 32;
            data[idx] = Math.floor(b * 0.96);
            data[idx + 1] = Math.floor(b);
            data[idx + 2] = Math.floor(b * 1.12);
          }
        } else if (mode === 'bump') {
          const v = snowInCrevice ? 75 : Math.floor(175 + stoneShade * 65 - dist * 95);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        } else {
          const v = snowInCrevice ? 205 : Math.floor(125 + stoneShade * 55);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
        }
        data[idx + 3] = 255;
      }
    }
  };

  return {
    map: makeCanvasTexture(size, 6, true, (d) => paintCobble(d, 'color')),
    bumpMap: makeCanvasTexture(size, 6, false, (d) => paintCobble(d, 'bump')),
    roughnessMap: makeCanvasTexture(size, 6, false, (d) => paintCobble(d, 'rough')),
  };
}

let cachedTextures: ChristmasPBRTextures | null = null;

/**
 * Lazily generates and caches procedural PBR texture sets across 3D scenes.
 */
export function getChristmasPBRTextures(): ChristmasPBRTextures {
  if (!cachedTextures) {
    cachedTextures = {
      snow: createSnowTextures(),
      stone: createStoneTextures(),
      bark: createBarkTextures(),
      pine: createPineTextures(),
      gold: createGoldTextures(),
      velvet: createVelvetTextures(),
      cobble: createCobbleTextures(),
    };
  }
  return cachedTextures;
}
