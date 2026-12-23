import * as THREE from 'three';

const GLSL_NOISE_CHUNK = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise21(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise21(p);
    p = rot * p * 2.03 + vec2(11.4, 7.2);
    a *= 0.5;
  }
  return v;
}
`;

/**
 * Sky Dome shader blending midnight sapphire night (with huge silver moon & stars),
 * flowing teal-violet polar aurora ribbons, and rose-gold frosted dawn.
 */
export function createCitadelSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color('#050b1d') },
      uHorizon: { value: new THREE.Color('#142a52') },
      uAuroraStrength: { value: 0.14 },
      uMoonVis: { value: 1.0 },
      uSunVis: { value: 0.0 },
      uMoonDir: { value: new THREE.Vector3(-0.08, 0.27, -0.96).normalize() },
      uSunDir: { value: new THREE.Vector3(0.45, 0.14, -0.88).normalize() },
      uMagicBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform float uAuroraStrength;
      uniform float uMoonVis;
      uniform float uSunVis;
      uniform vec3 uMoonDir;
      uniform vec3 uSunDir;
      uniform float uMagicBoost;
      varying vec3 vWorldDir;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float skyGrad = smoothstep(0.42, 0.92, h);
        vec3 col = mix(uHorizon, uZenith, skyGrad);

        // Starfield above horizon
        float starMask = smoothstep(0.02, 0.28, dir.y) * (1.0 - 0.85 * uSunVis);
        vec2 starUv = dir.xz / max(abs(dir.y) + 0.35, 0.35);
        vec2 grid = floor(starUv * 72.0);
        vec2 local = fract(starUv * 72.0) - 0.5;
        float rnd = hash21(grid);
        if (rnd > 0.962) {
          float dist = length(local);
          float twinkle = 0.6 + 0.4 * sin(uTime * (2.0 + rnd * 5.0) + rnd * 40.0);
          float dotStar = smoothstep(0.16, 0.01, dist) * twinkle * starMask;
          vec3 starCol = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.72), fract(rnd * 19.7));
          col += starCol * dotStar * 1.15;
        }

        // Flowing Polar Aurora ribbons (sky only, soft teal + polar violet)
        if (uAuroraStrength > 0.01 && dir.y > -0.05) {
          vec2 aurUv = vec2(atan(dir.x, dir.z) * 1.85, dir.y * 3.8);
          float wave1 = fbm4(vec2(aurUv.x * 1.6 + uTime * 0.055, aurUv.y * 0.8 - uTime * 0.03));
          float wave2 = fbm4(vec2(aurUv.x * 2.4 - uTime * 0.04, aurUv.y * 1.1 + 3.2));
          float band = smoothstep(0.36, 0.68, wave1) * smoothstep(0.32, 0.65, wave2);
          float heightMask = smoothstep(0.02, 0.24, dir.y) * smoothstep(0.88, 0.26, dir.y);
          float shimmer = 0.72 + 0.28 * sin(aurUv.x * 9.0 + uTime * 0.6 + wave1 * 6.0);
          vec3 aurTeal = vec3(0.14, 0.72, 0.66);
          vec3 aurViolet = vec3(0.42, 0.28, 0.78);
          vec3 aurCol = mix(aurTeal, aurViolet, smoothstep(0.14, 0.58, dir.y + wave2 * 0.14));
          col += aurCol * band * heightMask * shimmer * (uAuroraStrength * 0.92 + uMagicBoost * 0.35);
        }

        // Huge Silver Full Moon with delicate craters & corona
        if (uMoonVis > 0.01) {
          float cosAngle = dot(dir, uMoonDir);
          float disk = smoothstep(0.9964, 0.9971, cosAngle);
          float halo = pow(max(0.0, cosAngle), 44.0) * 0.36 + pow(max(0.0, cosAngle), 140.0) * 0.45;
          float crater = fbm4(dir.xy * 26.0);
          vec3 moonCol = mix(vec3(0.76, 0.83, 0.95), vec3(0.96, 0.98, 1.0), crater);
          col += vec3(0.62, 0.77, 0.98) * halo * uMoonVis;
          col = mix(col, moonCol * 1.18, disk * uMoonVis);
        }

        // Soft Rose-Gold Winter Dawn Sun Glow
        if (uSunVis > 0.01) {
          float cosSun = dot(dir, uSunDir);
          float sunGlow = pow(max(0.0, cosSun), 16.0) * 0.42 + pow(max(0.0, cosSun), 85.0) * 0.68;
          float solarCore = smoothstep(0.9965, 0.9985, cosSun);
          col += vec3(1.0, 0.76, 0.62) * sunGlow * uSunVis;
          col += vec3(1.0, 0.91, 0.82) * solarCore * 0.85 * uSunVis;
        }

        // Soft lower horizon mist blend
        float horizonGlow = smoothstep(0.28, -0.18, dir.y);
        col = mix(col, uHorizon * 0.95, horizonGlow * 0.72);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Multi-layered billowing GLSL snow-cloud ocean surging beneath the arched sky-bridges
 * and wrapping jagged granite cliff bases with exponential distance horizon dissolve.
 */
export function createCloudSeaMaterial(layerIndex: 0 | 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: layerIndex === 0,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color('#20375e') },
      uCrestColor: { value: new THREE.Color('#a4c4ea') },
      uWarmBounce: { value: new THREE.Color('#d4904b') },
      uFogColor: { value: new THREE.Color('#0e1f40') },
      uLayerOffset: { value: layerIndex === 0 ? 0.0 : 1.0 },
      uOpacity: { value: layerIndex === 0 ? 0.95 : 0.74 },
      uMagicBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uLayerOffset;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vElevation;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float speed = 0.08 + uLayerOffset * 0.05;
        vec2 p = wp.xz * 0.042 + vec2(uTime * speed, -uTime * speed * 0.45 + uLayerOffset * 13.7);
        float n1 = fbm4(p);
        float n2 = fbm4(p * 1.9 - vec2(uTime * 0.05, uTime * 0.03));
        float billow = (n1 * 0.65 + n2 * 0.35 - 0.38) * (4.6 - uLayerOffset * 1.2);
        wp.y += billow;
        vElevation = n1 * 0.65 + n2 * 0.35;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uCrestColor;
      uniform vec3 uWarmBounce;
      uniform vec3 uFogColor;
      uniform float uOpacity;
      uniform float uMagicBoost;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vElevation;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec2 flowUv = vWorldPos.xz * 0.055 + vec2(uTime * 0.035, -uTime * 0.02);
        float detail = fbm4(flowUv);
        float crest = smoothstep(0.32, 0.8, vElevation * 0.72 + detail * 0.36);

        // Keep cloud crests strictly below bloom threshold (<= 0.84) while lifting winter brightness
        vec3 col = mix(uBaseColor, uCrestColor * 0.88, crest);

        // Subtle golden glow scattered onto clouds near the Citadel core
        float radialCitadel = length(vWorldPos.xz);
        float warmScatter = smoothstep(42.0, 6.0, radialCitadel) * (0.28 + uMagicBoost * 0.28);
        col += uWarmBounce * warmScatter * (0.35 + crest * 0.65);

        // Smooth circular fade into the outer sky horizon (no hard plane border)
        float distFade = smoothstep(145.0, 56.0, radialCitadel);
        float depthFog = smoothstep(138.0, 42.0, radialCitadel);
        col = mix(uFogColor, col, depthFog);

        float alpha = uOpacity * distFade * smoothstep(0.18, 0.65, crest + 0.35);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom soft crystalline snowfall shader for near, middle, and far depth planes.
 */
export function createSnowfallMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uTint: { value: new THREE.Color('#b6cce8') },
      uMagicSwirl: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uMagicSwirl;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        float spanY = 64.0;
        p.y = mod(position.y - uTime * aSpeed + 16.0, spanY) - 16.0;
        p.x += sin(uTime * 0.65 + aPhase) * (1.2 + uMagicSwirl * 1.4);
        p.z += cos(uTime * 0.55 + aPhase * 1.3) * (1.2 + uMagicSwirl * 1.4);

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * uPixelRatio * (115.0 / max(-mvPos.z, 6.0)), 1.5, 11.0);
        vAlpha = smoothstep(-16.0, -7.0, p.y) * smoothstep(48.0, 36.0, p.y) * (0.42 + 0.42 * fract(aPhase));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.08, d);
        if (soft <= 0.01) discard;
        // Soft sub-bloom snow brightness so flakes glow gently without whiteout
        gl_FragColor = vec4(uTint * 0.72, soft * vAlpha);
      }
    `,
  });
}

/**
 * Custom rising paper-star lantern & golden stardust glow shader.
 */
export function createGoldenDustMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vLife;

      void main() {
        vLife = aLife;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * aLife * uPixelRatio * (140.0 / max(-mvPos.z, 5.0)), 0.0, 22.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBoost;
      varying float vLife;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = smoothstep(0.5, 0.0, d);
        glow = glow * glow;
        vec3 gold = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.94, 0.68), glow);
        gl_FragColor = vec4(gold * 1.15 * uBoost, glow * vLife * 0.88);
      }
    `,
  });
}

/**
 * Soft FBM billowing chimney smoke billboard shader (1 single InstancedMesh draw call).
 * Renders warm ember-kissed plumes near chimney flues fading cleanly into polar winds.
 */
export function createChimneySmokeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSmokeColor: { value: new THREE.Color('#dceaff') },
      uEmberColor: { value: new THREE.Color('#ffb366') },
      uWarmthBoost: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aPuffPosSize;
      attribute vec3 aPuffMeta;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      varying float vWarmth;

      void main() {
        vUv = uv;
        vAge = aPuffMeta.x;
        vSeed = aPuffMeta.y;
        vWarmth = aPuffMeta.z;

        // Spherical view-aligned quad billboarding without CPU matrix allocation or gl_PointSize limits
        vec4 mvCenter = viewMatrix * modelMatrix * vec4(aPuffPosSize.xyz, 1.0);
        mvCenter.xy += position.xy * aPuffPosSize.w;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSmokeColor;
      uniform vec3 uEmberColor;
      uniform float uWarmthBoost;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;
      varying float vWarmth;

      ${GLSL_NOISE_CHUNK}

      void main() {
        vec2 centered = vUv - 0.5;
        float angle = (vSeed - 0.5) * 6.2831 + vAge * 1.45;
        float cs = cos(angle);
        float sn = sin(angle);
        vec2 rotUv = mat2(cs, -sn, sn, cs) * centered;

        float swirlNoise = fbm4(rotUv * 3.8 + vec2(vSeed * 17.3, -uTime * 0.24 + vAge * 1.6));
        float dist = length(centered) + (swirlNoise - 0.5) * 0.16;
        float wisp = smoothstep(0.48, 0.08, dist) * smoothstep(0.14, 0.78, swirlNoise);

        // Quick soft emerge out of the pot, slow smooth dispersion into polar air
        float lifeEnvelope = smoothstep(0.0, 0.12, vAge) * pow(smoothstep(1.0, 0.14, vAge), 1.25);
        float alpha = wisp * lifeEnvelope * (0.54 + (1.0 - vAge) * 0.24);
        if (alpha < 0.008) discard;

        // Subtle warm firelight underlighting right above chimney mouth, crisp frosty plume aloft
        float hearthBlend = smoothstep(0.3, 0.0, vAge) * (0.58 + uWarmthBoost * 0.35) * vWarmth;
        vec3 col = mix(uSmokeColor * 0.84, uEmberColor * 0.86, hearthBlend);
        col += vec3(0.07, 0.09, 0.11) * swirlNoise;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Subtle cold crystalline frost-mist & vignette ShaderPass for EffectComposer.
 */
export const CitadelFrostMistShader = {
  uniforms: {
    tDiffuse: { value: null },
    uMistColor: { value: new THREE.Color('#8fd3ff') },
    uMistAmount: { value: 0.09 },
    uVignette: { value: 0.14 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uMistColor;
    uniform float uMistAmount;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec2 centered = (vUv - 0.5) * vec2(1.15, 1.0);
      float edgeDist = dot(centered, centered);
      float edgeFrost = smoothstep(0.18, 0.82, edgeDist);

      vec3 col = mix(base.rgb, uMistColor * 0.34 + base.rgb * 0.72, edgeFrost * uMistAmount);
      col *= 1.0 - edgeFrost * uVignette;

      gl_FragColor = vec4(col, base.a);
    }
  `,
};
