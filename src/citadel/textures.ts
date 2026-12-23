import * as THREE from 'three';

export interface CitadelPbrTextures {
  stoneMap: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  snowMap: THREE.CanvasTexture;
  snowNormal: THREE.CanvasTexture;
  snowRough: THREE.CanvasTexture;
  slateRedMap: THREE.CanvasTexture;
  slateGreenMap: THREE.CanvasTexture;
  slateNormal: THREE.CanvasTexture;
  slateRough: THREE.CanvasTexture;
  timberMap: THREE.CanvasTexture;
  timberNormal: THREE.CanvasTexture;
  candyMap: THREE.CanvasTexture;
  windowMap: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  roseWindowMap: THREE.CanvasTexture;
  roseWindowEmissive: THREE.CanvasTexture;
  goldMap: THREE.CanvasTexture;
  goldNormal: THREE.CanvasTexture;
  clockFaceMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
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

function buildNormalFromHeight(
  heights: Float32Array,
  size: number,
  strength: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx && typeof ctx.createImageData === 'function') {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
        const inv = 1 / Math.hypot(dx, dy, 1);
        const nx = -dx * inv;
        const ny = -dy * inv;
        const nz = inv;
        const idx = (y * size + x) * 4;
        data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTexture(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  isSRGB: boolean,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function paintPixelTexture(
  size: number,
  repeat: number,
  isSRGB: boolean,
  painter: (data: Uint8ClampedArray, size: number) => void
): THREE.CanvasTexture {
  return makeTexture(size, size, repeat, repeat, isSRGB, (ctx) => {
    if (typeof ctx.createImageData !== 'function') return;
    const img = ctx.createImageData(size, size);
    painter(img.data, size);
    ctx.putImageData(img, 0, 0);
  });
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Generates crisp procedural Canvas2D PBR textures (Color, Normal, Roughness, Emissive)
 * with zero external image fetches so dist-wall runs strictly offline.
 */
export function createCitadelPbrTextures(): CitadelPbrTextures {
  const s = 128;
  const allTextures: THREE.CanvasTexture[] = [];
  const track = <T extends THREE.CanvasTexture>(tex: T): T => {
    allTextures.push(tex);
    return tex;
  };

  // 1. Carved Ashlar Stone (Color + Soft Height-Derived Normal + Matte Roughness)
  const stoneHeights = new Float32Array(s * s);
  const stoneMap = track(
    paintPixelTexture(s, 2, true, (data) => {
      for (let y = 0; y < s; y++) {
        const row = Math.floor(y / 24);
        const offset = (row % 2) * 20;
        const seamY = y % 24 < 2;
        for (let x = 0; x < s; x++) {
          const bx = (x + offset) % 40;
          const seamX = bx < 2;
          const blockHash = hash2D(Math.floor((x + offset) / 40), row);
          const grain = valueNoise2D(x * 0.16, y * 0.16);
          const frost = Math.max(0, grain - 0.68) * 0.45;
          const mortar = seamX || seamY;
          const h = mortar ? 0.28 : 0.62 + grain * 0.22 + blockHash * 0.1;
          stoneHeights[y * s + x] = h;
          const base = mortar ? 58 : 88 + blockHash * 22 + grain * 16;
          const idx = (y * s + x) * 4;
          data[idx] = clampByte(base * 0.92 + frost * 58);
          data[idx + 1] = clampByte(base * 0.96 + frost * 64);
          data[idx + 2] = clampByte(base * 1.07 + frost * 74);
          data[idx + 3] = 255;
        }
      }
    })
  );
  const stoneNormal = track(buildNormalFromHeight(stoneHeights, s, 1.8));
  const stoneRough = track(
    paintPixelTexture(s, 2, false, (data) => {
      for (let i = 0; i < s * s; i++) {
        const v = clampByte(218 - stoneHeights[i] * 35);
        data[i * 4] = v;
        data[i * 4 + 1] = v;
        data[i * 4 + 2] = v;
        data[i * 4 + 3] = 255;
      }
    })
  );

  // 2. Crisp Crystalline Snow (Albedo kept <= 178/255 so snow never triggers UnrealBloom whiteout)
  const snowHeights = new Float32Array(s * s);
  const snowMap = track(
    paintPixelTexture(s, 3, true, (data) => {
      const rand = mulberry32(404);
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const drift = valueNoise2D(x * 0.1, y * 0.1) * 0.72 + valueNoise2D(x * 0.28, y * 0.28) * 0.28;
          const grain = rand() * 0.05;
          snowHeights[y * s + x] = drift + grain;
          const idx = (y * s + x) * 4;
          const base = 148 + drift * 24 + grain * 12;
          data[idx] = clampByte(base * 0.92);
          data[idx + 1] = clampByte(base * 0.96);
          data[idx + 2] = clampByte(base * 1.05);
          data[idx + 3] = 255;
        }
      }
    })
  );
  const snowNormal = track(buildNormalFromHeight(snowHeights, s, 1.6));
  const snowRough = track(
    paintPixelTexture(s, 3, false, (data) => {
      for (let i = 0; i < s * s; i++) {
        const v = clampByte(210 + (snowHeights[i] % 0.1) * 200);
        data[i * 4] = v;
        data[i * 4 + 1] = v;
        data[i * 4 + 2] = v;
        data[i * 4 + 3] = 255;
      }
    })
  );

  // 3. Glazed Ceramic Scallop Slate (Rich Crimson & Pine Slate with smooth specular roughness)
  const slateHeights = new Float32Array(s * s);
  const createSlate = (rCol: number, gCol: number, bCol: number) =>
    track(
      paintPixelTexture(s, 3, true, (data) => {
        for (let y = 0; y < s; y++) {
          const row = Math.floor(y / 16);
          const rowT = (y % 16) / 16;
          for (let x = 0; x < s; x++) {
            const tile = (x + (row % 2) * 8) % 16;
            const arch = Math.hypot((tile - 8) / 8, rowT * 0.9);
            const isEdge = rowT < 0.12 || arch > 1.08;
            const h = isEdge ? 0.35 : 0.72 + (1 - rowT) * 0.22;
            slateHeights[y * s + x] = h;
            const tint = 0.84 + hash2D(Math.floor(x / 16), row) * 0.18;
            const idx = (y * s + x) * 4;
            data[idx] = clampByte(rCol * tint);
            data[idx + 1] = clampByte(gCol * tint);
            data[idx + 2] = clampByte(bCol * tint);
            data[idx + 3] = 255;
          }
        }
      })
    );
  const slateRedMap = createSlate(142, 24, 36);
  const slateGreenMap = createSlate(24, 84, 54);
  const slateNormal = track(buildNormalFromHeight(slateHeights, s, 1.5));
  const slateRough = track(
    paintPixelTexture(s, 3, false, (data) => {
      for (let i = 0; i < s * s; i++) {
        const v = clampByte(132 + (1 - slateHeights[i]) * 70);
        data[i * 4] = v;
        data[i * 4 + 1] = v;
        data[i * 4 + 2] = v;
        data[i * 4 + 3] = 255;
      }
    })
  );

  // 4. Timber-Frame & Gingerbread Woodgrain
  const timberHeights = new Float32Array(s * s);
  const timberMap = track(
    paintPixelTexture(s, 2, true, (data) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const grain = Math.sin(y * 0.38 + valueNoise2D(x * 0.14, y * 0.08) * 6.0) * 0.5 + 0.5;
          const plank = y % 32 < 2 ? 0.2 : 1.0;
          timberHeights[y * s + x] = grain * plank;
          const idx = (y * s + x) * 4;
          data[idx] = clampByte((74 + grain * 40) * plank);
          data[idx + 1] = clampByte((44 + grain * 24) * plank);
          data[idx + 2] = clampByte((26 + grain * 14) * plank);
          data[idx + 3] = 255;
        }
      }
    })
  );
  const timberNormal = track(buildNormalFromHeight(timberHeights, s, 2.0));

  // 5. Candy Cane Peppermint Spiral
  const candyMap = track(
    makeTexture(128, 128, 1, 2, true, (ctx, w, h) => {
      ctx.fillStyle = '#d9e3f0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b91b2b';
      for (let i = -w; i < w * 2; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 15, 0);
        ctx.lineTo(i + 15 + h, h);
        ctx.lineTo(i + h, h);
        if (typeof ctx.closePath === 'function') {
          ctx.closePath();
        }
        ctx.fill();
      }
    })
  );

  // 6. Warm Leaded Gothic Mullioned Windows (Color + Emissive)
  const paintWindow = (isEmissive: boolean) =>
    track(
      makeTexture(128, 192, 1, 1, true, (ctx, w, h) => {
        ctx.fillStyle = isEmissive ? '#000000' : '#1b1322';
        ctx.fillRect(0, 0, w, h);
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 6, w * 0.5, h * 0.45, w * 0.65);
        grad.addColorStop(0, '#fff2c2');
        grad.addColorStop(0.55, '#ffb84d');
        grad.addColorStop(1, '#c96b1f');
        ctx.fillStyle = grad;
        ctx.fillRect(8, 8, w - 16, h - 16);

        ctx.fillStyle = isEmissive ? '#090608' : '#241b2e';
        ctx.fillRect(w * 0.47, 4, w * 0.06, h - 8);
        for (let y = 48; y < h - 20; y += 44) {
          ctx.fillRect(6, y, w - 12, 6);
        }
        ctx.strokeStyle = isEmissive ? '#090608' : '#3a2c44';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.36, w * 0.34, Math.PI, 0);
        ctx.stroke();
      })
    );
  const windowMap = paintWindow(false);
  const windowEmissive = paintWindow(true);

  // 7. Ornate Rose Window (Stained Glass Tracery)
  const paintRose = (isEmissive: boolean) =>
    track(
      makeTexture(256, 256, 1, 1, true, (ctx, w, h) => {
        ctx.fillStyle = '#070a14';
        ctx.fillRect(0, 0, w, h);
        const cx = w * 0.5;
        const cy = h * 0.5;
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 114);
        grad.addColorStop(0, '#fff8d6');
        grad.addColorStop(0.38, '#f5b84c');
        grad.addColorStop(0.7, '#d1353b');
        grad.addColorStop(1, '#2f5f9f');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 116, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isEmissive ? '#08050a' : '#201829';
        ctx.lineWidth = 6;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 32, 0, Math.PI * 2);
        ctx.stroke();
      })
    );
  const roseWindowMap = paintRose(false);
  const roseWindowEmissive = paintRose(true);

  // 8. Brushed Gilded Brass
  const goldHeights = new Float32Array(s * s);
  const goldMap = track(
    paintPixelTexture(s, 3, true, (data) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const brush = valueNoise2D(x * 0.5, y * 0.08) * 0.16;
          goldHeights[y * s + x] = 0.5 + brush;
          const idx = (y * s + x) * 4;
          data[idx] = clampByte(226 + brush * 50);
          data[idx + 1] = clampByte(178 + brush * 40);
          data[idx + 2] = clampByte(78 + brush * 22);
          data[idx + 3] = 255;
        }
      }
    })
  );
  const goldNormal = track(buildNormalFromHeight(goldHeights, s, 1.4));

  // 9. Bell-Tower Roman Clock Face
  const clockFaceMap = track(
    makeTexture(256, 256, 1, 1, true, (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
      grad.addColorStop(0, '#fff7d9');
      grad.addColorStop(0.85, '#f2cc7e');
      grad.addColorStop(1, '#a97b2c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#332211';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86);
        ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
        ctx.stroke();
      }
      // Hands pointing right near midnight (11:55 Christmas Eve!)
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 12, cy - 58);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 32, cy - 78);
      ctx.stroke();
    })
  );

  // 10. Additive Glow Halo Sprite
  const glowSprite = track(
    makeTexture(128, 128, 1, 1, true, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255, 246, 214, 1)');
      grad.addColorStop(0.28, 'rgba(255, 210, 115, 0.72)');
      grad.addColorStop(0.62, 'rgba(232, 165, 58, 0.18)');
      grad.addColorStop(1, 'rgba(232, 165, 58, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    })
  );

  return {
    stoneMap,
    stoneNormal,
    stoneRough,
    snowMap,
    snowNormal,
    snowRough,
    slateRedMap,
    slateGreenMap,
    slateNormal,
    slateRough,
    timberMap,
    timberNormal,
    candyMap,
    windowMap,
    windowEmissive,
    roseWindowMap,
    roseWindowEmissive,
    goldMap,
    goldNormal,
    clockFaceMap,
    glowSprite,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
