import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createChimneySmokeMaterial, createGoldenDustMaterial, createSnowfallMaterial } from './shaders';
import type { CitadelPbrTextures } from './textures';

interface ReindeerSlot {
  x: number;
  y: number;
  z: number;
  phase: number;
  isRudolph: boolean;
}

interface OwlSlot {
  radius: number;
  baseY: number;
  speed: number;
  phase: number;
  verticalAmp: number;
  scale: number;
}

interface StarLanternMeta {
  angle: number;
  radius: number;
  yOffset: number;
  riseSpeed: number;
  swayPhase: number;
  scale: number;
}

export interface CitadelEntitiesHandle {
  group: THREE.Group;
  sleighRoot: THREE.Group;
  getSleighWorldPos: (out?: THREE.Vector3) => THREE.Vector3;
  update: (
    dt: number,
    time: number,
    magicProgress: number,
    snowTintHex: string,
    smokeTintHex?: string
  ) => void;
}

function hash1(n: number): number {
  const s = Math.sin(n * 91.7 + 193.3) * 43758.5453;
  return s - Math.floor(s);
}

function fuseNonIndexed(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged ?? parts[0].clone();
}

/**
 * Creates Santa's Sleigh & 9 Articulated Instanced Reindeer (Rudolph leading 4 pairs),
 * 14 soaring Instanced Snowy Owls, 165 rising 5-pointed Paper-Star Lanterns,
 * volumetric-look FBM Chimney Smoke plumes, golden stardust trail, and 3-depth snowfall.
 */
export function buildCitadelEntities(
  textures: CitadelPbrTextures,
  chimneyEmitters: THREE.Vector3[] = []
): CitadelEntitiesHandle {
  const group = new THREE.Group();

  // ============================================================================
  // 1. SANTA'S SLEIGH & 9 ARTICULATED REINDEER (INSTANCED FOR 60 FPS)
  // ============================================================================
  const sleighRoot = new THREE.Group();
  group.add(sleighRoot);

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: '#c21f30',
    roughness: 0.28,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.goldMap,
    color: '#f5cd6a',
    roughness: 0.24,
    metalness: 0.88,
  });
  const coatMat = new THREE.MeshStandardMaterial({ color: '#8f5935', roughness: 0.72 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#f0dec2', roughness: 0.5 });

  // Sleigh hull & runners (batched static parts inside sleighRoot)
  const crimsonParts: THREE.BufferGeometry[] = [];
  const hullGeo = new THREE.BoxGeometry(1.15, 0.65, 1.85);
  hullGeo.translate(0, 0.55, 0);
  crimsonParts.push(hullGeo);
  const backGeo = new THREE.BoxGeometry(1.18, 0.65, 0.22);
  backGeo.rotateX(-0.24);
  backGeo.translate(0, 1.05, -0.82);
  crimsonParts.push(backGeo);
  const santaCoatGeo = new THREE.ConeGeometry(0.32, 0.72, 10);
  santaCoatGeo.translate(0, 1.05, 0.25);
  crimsonParts.push(santaCoatGeo);
  const santaHatGeo = new THREE.ConeGeometry(0.18, 0.36, 8);
  santaHatGeo.rotateX(-0.25);
  santaHatGeo.translate(0, 1.72, 0.22);
  crimsonParts.push(santaHatGeo);
  sleighRoot.add(new THREE.Mesh(fuseNonIndexed(crimsonParts), crimsonMat));

  const goldParts: THREE.BufferGeometry[] = [];
  const trimGeo = new THREE.BoxGeometry(1.22, 0.14, 1.92);
  trimGeo.translate(0, 0.9, 0);
  goldParts.push(trimGeo);
  for (const sx of [-0.54, 0.54]) {
    const runnerPts = [
      new THREE.Vector3(sx, 0.12, -1.05),
      new THREE.Vector3(sx, 0.08, 0),
      new THREE.Vector3(sx, 0.14, 0.92),
      new THREE.Vector3(sx, 0.52, 1.24),
    ];
    goldParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runnerPts), 14, 0.055, 6, false));
  }
  sleighRoot.add(new THREE.Mesh(fuseNonIndexed(goldParts), goldMat));

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), coatMat);
  sack.scale.set(1.1, 0.95, 1.05);
  sack.position.set(0, 0.96, -0.45);
  sleighRoot.add(sack);

  const santaHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ffd9c2', roughness: 0.6 })
  );
  santaHead.position.set(0, 1.48, 0.25);
  sleighRoot.add(santaHead);

  // Build Reindeer Slots (8 in 4 pairs + Lead Rudolph)
  const reindeerSlots: ReindeerSlot[] = [];
  const harnessPts: THREE.Vector3[] = [];
  const pairZ = [2.1, 3.4, 4.7, 6.0];
  pairZ.forEach((pz, rowIdx) => {
    for (const sx of [-0.52, 0.52]) {
      reindeerSlots.push({
        x: sx,
        y: 0.16,
        z: pz,
        phase: rowIdx * 0.72 + (sx > 0 ? 0.35 : 0),
        isRudolph: false,
      });
      harnessPts.push(new THREE.Vector3(sx * 0.5, 0.72, 0.85));
      harnessPts.push(new THREE.Vector3(sx, 0.58, pz + 0.2));
    }
  });
  reindeerSlots.push({ x: 0, y: 0.22, z: 7.45, phase: 3.1, isRudolph: true });
  harnessPts.push(new THREE.Vector3(-0.52, 0.58, 6.2), new THREE.Vector3(0, 0.62, 7.65));
  harnessPts.push(new THREE.Vector3(0.52, 0.58, 6.2), new THREE.Vector3(0, 0.62, 7.65));

  const reinGeo = new THREE.BufferGeometry().setFromPoints(harnessPts);
  const reinMat = new THREE.LineBasicMaterial({ color: '#f3cb6c', transparent: true, opacity: 0.82 });
  sleighRoot.add(new THREE.LineSegments(reinGeo, reinMat));

  // Instanced Reindeer Geometries (Torso, Collar, Neck+Head, Branched Antlers, 36 Legs)
  const torsoGeo = new THREE.CapsuleGeometry(0.18, 0.52, 4, 8);
  torsoGeo.rotateX(Math.PI / 2);
  torsoGeo.translate(0, 0.48, 0);
  const torsoInst = new THREE.InstancedMesh(torsoGeo, coatMat, 9);

  const collarGeo = new THREE.TorusGeometry(0.2, 0.035, 6, 12);
  collarGeo.translate(0, 0.52, 0.25);
  const collarInst = new THREE.InstancedMesh(collarGeo, goldMat, 9);

  const neckGeo = new THREE.CylinderGeometry(0.09, 0.13, 0.36, 7);
  neckGeo.rotateX(0.42);
  neckGeo.translate(0, 0.14, 0.08);
  const headBoxGeo = new THREE.BoxGeometry(0.18, 0.16, 0.28);
  headBoxGeo.translate(0, 0.3, 0.2);
  const headInst = new THREE.InstancedMesh(fuseNonIndexed([neckGeo, headBoxGeo]), coatMat, 9);

  const antlerParts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const beam = new THREE.CylinderGeometry(0.018, 0.025, 0.34, 5);
    beam.rotateZ(-side * 0.34);
    beam.rotateX(-0.2);
    beam.translate(side * 0.09, 0.46, 0.12);
    antlerParts.push(beam);

    const tine = new THREE.CylinderGeometry(0.014, 0.018, 0.18, 5);
    tine.rotateZ(-side * 0.65);
    tine.rotateX(0.45);
    tine.translate(side * 0.15, 0.5, 0.16);
    antlerParts.push(tine);
  }
  const antlerInst = new THREE.InstancedMesh(fuseNonIndexed(antlerParts), antlerMat, 9);

  const legGeo = new THREE.CylinderGeometry(0.036, 0.024, 0.42, 6);
  legGeo.translate(0, -0.21, 0);
  const legInst = new THREE.InstancedMesh(legGeo, coatMat, 36);
  legInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  headInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  antlerInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // Set static torso + collar matrices once
  const initM = new THREE.Matrix4();
  reindeerSlots.forEach((slot, idx) => {
    initM.makeTranslation(slot.x, slot.y, slot.z);
    torsoInst.setMatrixAt(idx, initM);
    collarInst.setMatrixAt(idx, initM);
  });
  sleighRoot.add(torsoInst, collarInst, headInst, antlerInst, legInst);

  // Lead Rudolph Glowing Nose
  const rudolphNosePivot = new THREE.Group();
  rudolphNosePivot.position.set(0, 0.22 + 0.56, 7.45 + 0.28);
  const noseMat = new THREE.MeshStandardMaterial({
    color: '#ff2b3b',
    emissive: '#ff1f2d',
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), noseMat);
  nose.position.set(0, 0.3, 0.36);
  rudolphNosePivot.add(nose);
  const noseHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#ff3b47',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  noseHalo.scale.set(0.75, 0.75, 1);
  nose.add(noseHalo);
  sleighRoot.add(rudolphNosePivot);

  sleighRoot.scale.setScalar(0.88);

  // Golden Stardust Ribbon Trail behind Sleigh
  const trailCount = 150;
  const trailPos = new Float32Array(trailCount * 3);
  const trailLife = new Float32Array(trailCount);
  const trailSize = new Float32Array(trailCount);
  for (let i = 0; i < trailCount; i++) {
    trailLife[i] = i / trailCount;
    trailSize[i] = 1.6 + hash1(i * 3.1) * 2.2;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('aLife', new THREE.BufferAttribute(trailLife, 1));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSize, 1));
  const trailMat = createGoldenDustMaterial();
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  group.add(trailPoints);
  let trailCursor = 0;

  // ============================================================================
  // 2. 14 INSTANCED SNOWY OWLS (4 DRAW CALLS INSTEAD OF 70!)
  // ============================================================================
  const owlPlumageMat = new THREE.MeshStandardMaterial({
    color: '#e8f1fc',
    roughness: 0.58,
    metalness: 0.04,
  });
  const owlBeakMat = new THREE.MeshStandardMaterial({ color: '#f0bf54', roughness: 0.38 });

  const owlBodySphere = new THREE.SphereGeometry(0.18, 8, 8);
  owlBodySphere.scale(0.85, 0.72, 1.45);
  const owlHeadSphere = new THREE.SphereGeometry(0.13, 8, 8);
  owlHeadSphere.translate(0, 0.06, 0.22);
  const owlBodyInst = new THREE.InstancedMesh(
    fuseNonIndexed([owlBodySphere, owlHeadSphere]),
    owlPlumageMat,
    14
  );
  owlBodyInst.frustumCulled = false;
  owlBodyInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const owlBeakGeo = new THREE.ConeGeometry(0.035, 0.09, 5);
  owlBeakGeo.rotateX(Math.PI / 2);
  owlBeakGeo.translate(0, 0.04, 0.34);
  const owlBeakInst = new THREE.InstancedMesh(owlBeakGeo, owlBeakMat, 14);
  owlBeakInst.frustumCulled = false;
  owlBeakInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const leftWingGeo = new THREE.BoxGeometry(0.42, 0.03, 0.22);
  leftWingGeo.translate(-0.21, 0, 0);
  const owlLeftWingInst = new THREE.InstancedMesh(leftWingGeo, owlPlumageMat, 14);
  owlLeftWingInst.frustumCulled = false;
  owlLeftWingInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const rightWingGeo = new THREE.BoxGeometry(0.42, 0.03, 0.22);
  rightWingGeo.translate(0.21, 0, 0);
  const owlRightWingInst = new THREE.InstancedMesh(rightWingGeo, owlPlumageMat, 14);
  owlRightWingInst.frustumCulled = false;
  owlRightWingInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  group.add(owlBodyInst, owlBeakInst, owlLeftWingInst, owlRightWingInst);

  const owlSlots: OwlSlot[] = Array.from({ length: 14 }, (_, i) => ({
    radius: 13.5 + (i % 5) * 3.1,
    baseY: 8.5 + (i % 4) * 3.2,
    speed: (i % 2 === 0 ? 1 : -1) * (0.22 + hash1(i * 2.7) * 0.14),
    phase: (i / 14) * Math.PI * 2,
    verticalAmp: 0.9 + hash1(i * 5.2) * 1.1,
    scale: 0.85 + hash1(i * 4.1) * 0.45,
  }));

  // ============================================================================
  // 3. 165 RISING 5-POINTED PAPER-STAR LANTERNS ("NGÀN ĐÈN SAO")
  // ============================================================================
  const starShape = new THREE.Shape();
  for (let p = 0; p < 10; p++) {
    const r = p % 2 === 0 ? 0.19 : 0.085;
    const ang = (p / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (p === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const lanternCount = 165;
  const lanternGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  lanternGeo.center();

  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe8ad',
    emissive: '#ffbc52',
    emissiveIntensity: 1.42,
    roughness: 0.28,
  });
  const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
  lanternInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const lanternMeta: StarLanternMeta[] = [];

  for (let i = 0; i < lanternCount; i++) {
    const a = hash1(i * 1.37) * Math.PI * 2;
    const rad = 7.2 + hash1(i * 2.91) * 18.8;
    lanternMeta.push({
      angle: a,
      radius: rad,
      yOffset: hash1(i * 4.13) * 32.0,
      riseSpeed: 0.55 + hash1(i * 5.71) * 0.65,
      swayPhase: hash1(i * 7.19) * Math.PI * 2,
      scale: 0.68 + hash1(i * 8.43) * 0.52,
    });
    lanternInst.setColorAt(
      i,
      new THREE.Color(i % 3 === 0 ? '#ffd56b' : i % 3 === 1 ? '#ff9f54' : '#fff4d4')
    );
  }
  if (lanternInst.instanceColor) lanternInst.instanceColor.needsUpdate = true;
  group.add(lanternInst);

  // ============================================================================
  // 4. THREE-DEPTH LAYERED FALLING SNOW (NEAR, MID, FAR)
  // ============================================================================
  const snowCount = 2100;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSize = new Float32Array(snowCount);
  const snowPhase = new Float32Array(snowCount);
  const snowSpeed = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    const depthTier = i % 3;
    const span = depthTier === 0 ? 48 : depthTier === 1 ? 78 : 112;
    snowPos[i * 3] = (hash1(i * 3.17) - 0.5) * span;
    snowPos[i * 3 + 1] = hash1(i * 6.41) * 64 - 16;
    snowPos[i * 3 + 2] = (hash1(i * 9.83) - 0.5) * span;
    snowSize[i] = depthTier === 0 ? 1.85 : depthTier === 1 ? 1.35 : 0.9;
    snowPhase[i] = hash1(i * 11.13) * Math.PI * 2;
    snowSpeed[i] = (depthTier === 0 ? 2.4 : depthTier === 1 ? 1.7 : 1.15) + hash1(i * 13.7) * 0.8;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSize, 1));
  snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhase, 1));
  snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(snowSpeed, 1));
  const snowMat = createSnowfallMaterial();
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  group.add(snowPoints);

  // ============================================================================
  // 5. VOLUMETRIC-LOOK SWIRLING CHIMNEY SMOKE PLUMES (1 SINGLE INSTANCED DRAW CALL)
  // ============================================================================
  const puffsPerChimney = 38;
  const effectiveEmitters = chimneyEmitters.length > 0 ? chimneyEmitters : [];
  const smokeCount = effectiveEmitters.length * puffsPerChimney;
  const smokePosSize = new Float32Array(Math.max(1, smokeCount) * 4);
  const smokeMeta = new Float32Array(Math.max(1, smokeCount) * 3);
  const smokePosSizeAttr = new THREE.InstancedBufferAttribute(smokePosSize, 4);
  smokePosSizeAttr.setUsage(THREE.DynamicDrawUsage);
  const smokeMetaAttr = new THREE.InstancedBufferAttribute(smokeMeta, 3);
  smokeMetaAttr.setUsage(THREE.DynamicDrawUsage);

  const smokeSlots: Array<{
    emitterIdx: number;
    phase01: number;
    seed: number;
    rate: number;
    heightScale: number;
  }> = [];

  let smokeMat: THREE.ShaderMaterial | null = null;
  if (smokeCount > 0) {
    const quadGeo = new THREE.PlaneGeometry(1, 1);
    quadGeo.setAttribute('aPuffPosSize', smokePosSizeAttr);
    quadGeo.setAttribute('aPuffMeta', smokeMetaAttr);
    smokeMat = createChimneySmokeMaterial();
    const smokeInst = new THREE.InstancedMesh(quadGeo, smokeMat, smokeCount);
    smokeInst.frustumCulled = false;
    const identityM = new THREE.Matrix4();

    for (let c = 0; c < effectiveEmitters.length; c++) {
      for (let p = 0; p < puffsPerChimney; p++) {
        const idx = c * puffsPerChimney + p;
        smokeInst.setMatrixAt(idx, identityM);
        smokeSlots.push({
          emitterIdx: c,
          phase01: p / puffsPerChimney + hash1(idx * 2.13) * 0.025,
          seed: hash1(idx * 7.41),
          rate: 0.145 + hash1(idx * 3.89) * 0.035,
          heightScale: c === 1 ? 1.18 : c === 0 ? 1.05 : 0.92,
        });
      }
    }
    smokeInst.instanceMatrix.needsUpdate = true;
    group.add(smokeInst);
  }

  // Pre-allocated zero-GC scratch objects
  const dummy = new THREE.Object3D();
  const wingDummy = new THREE.Object3D();
  const headObj = new THREE.Object3D();
  const legObj = new THREE.Object3D();
  const nextSleighPos = new THREE.Vector3();
  const lookAheadPos = new THREE.Vector3();
  const owlNextTarget = new THREE.Vector3();
  const tmpWingOffset = new THREE.Vector3();
  const tmpTint = new THREE.Color();

  const legOffsets: Array<[number, number]> = [
    [-0.11, 0.22],
    [0.11, 0.22],
    [-0.11, -0.22],
    [0.11, -0.22],
  ];

  const sampleSleighPath = (t: number, magicProgress: number, out: THREE.Vector3): THREE.Vector3 => {
    const theta = t * 0.28 + magicProgress * Math.PI * 1.15;
    const baseRx = 23.0;
    const baseRz = 21.5;
    const x = Math.sin(theta) * baseRx + Math.sin(theta * 2.0) * 3.5;
    const z = -Math.cos(theta) * baseRz - 1.5;
    const y =
      17.5 +
      Math.sin(theta * 2.0 + 0.5) * 3.2 -
      (magicProgress > 0 ? Math.sin(magicProgress * Math.PI) * 2.2 : 0);
    return out.set(x, y, z);
  };

  sampleSleighPath(0, 0, nextSleighPos);
  sleighRoot.position.copy(nextSleighPos);

  return {
    group,
    sleighRoot,
    getSleighWorldPos: (out = new THREE.Vector3()) => out.copy(sleighRoot.position),
    update: (dt, time, magicProgress, snowTintHex, smokeTintHex = '#d8e9ff') => {
      const magicEnvelope = magicProgress > 0 ? Math.sin(magicProgress * Math.PI) : 0;

      // Sleigh Position, Banking Tangent & Articulated Instanced Reindeer Gallop
      sampleSleighPath(time, magicProgress, nextSleighPos);
      sampleSleighPath(time + 0.08, magicProgress, lookAheadPos);
      sleighRoot.position.copy(nextSleighPos);
      sleighRoot.lookAt(lookAheadPos);
      sleighRoot.rotateZ(-0.14 * Math.cos(time * 0.56));

      for (let r = 0; r < reindeerSlots.length; r++) {
        const slot = reindeerSlots[r];
        const gPhase = time * 8.5 + slot.phase;
        const nod = Math.sin(gPhase) * 0.14;

        headObj.position.set(slot.x, slot.y + 0.56, slot.z + 0.28);
        headObj.rotation.set(nod, 0, 0);
        headObj.scale.setScalar(1);
        headObj.updateMatrix();
        headInst.setMatrixAt(r, headObj.matrix);
        antlerInst.setMatrixAt(r, headObj.matrix);
        if (slot.isRudolph) {
          rudolphNosePivot.rotation.x = nod;
        }

        const swingFront0 = Math.sin(gPhase) * 0.62;
        const swingFront1 = Math.sin(gPhase + 0.35) * 0.62;
        const swingBack0 = -Math.sin(gPhase + 0.2) * 0.58;
        const swingBack1 = -Math.sin(gPhase + 0.55) * 0.58;
        const swings = [swingFront0, swingFront1, swingBack0, swingBack1];

        for (let l = 0; l < 4; l++) {
          const [lx, lz] = legOffsets[l];
          legObj.position.set(slot.x + lx, slot.y + 0.42, slot.z + lz);
          legObj.rotation.set(swings[l], 0, 0);
          legObj.scale.setScalar(1);
          legObj.updateMatrix();
          legInst.setMatrixAt(r * 4 + l, legObj.matrix);
        }
      }
      headInst.instanceMatrix.needsUpdate = true;
      antlerInst.instanceMatrix.needsUpdate = true;
      legInst.instanceMatrix.needsUpdate = true;

      // Emit golden stardust behind sleigh
      if (dt > 0) {
        for (let emit = 0; emit < 2; emit++) {
          const i3 = trailCursor * 3;
          trailPos[i3] = nextSleighPos.x + (Math.random() - 0.5) * 0.7;
          trailPos[i3 + 1] = nextSleighPos.y + 0.35 + (Math.random() - 0.5) * 0.4;
          trailPos[i3 + 2] = nextSleighPos.z + (Math.random() - 0.5) * 0.7;
          trailLife[trailCursor] = 1.0;
          trailCursor = (trailCursor + 1) % trailCount;
        }
        for (let i = 0; i < trailCount; i++) {
          trailLife[i] = Math.max(0, trailLife[i] - dt * 0.42);
          trailPos[i * 3 + 1] -= dt * 0.55;
        }
        trailGeo.attributes.position.needsUpdate = true;
        trailGeo.attributes.aLife.needsUpdate = true;
        trailMat.uniforms.uBoost.value = 1.0 + magicEnvelope * 0.85;
      }

      // 14 Instanced Snowy Owls thermal glide + wing flap
      for (let i = 0; i < owlSlots.length; i++) {
        const owl = owlSlots[i];
        const ang = owl.phase + time * owl.speed;
        const ox = Math.cos(ang) * owl.radius;
        const oz = Math.sin(ang) * owl.radius;
        const oy = owl.baseY + Math.sin(time * 0.9 + owl.phase) * owl.verticalAmp;
        const nextAng = ang + owl.speed * 0.05;

        dummy.position.set(ox, oy, oz);
        owlNextTarget.set(Math.cos(nextAng) * owl.radius, oy, Math.sin(nextAng) * owl.radius);
        dummy.lookAt(owlNextTarget);
        dummy.scale.setScalar(owl.scale);
        dummy.updateMatrix();
        owlBodyInst.setMatrixAt(i, dummy.matrix);
        owlBeakInst.setMatrixAt(i, dummy.matrix);

        const flap = Math.sin(time * 6.8 + owl.phase * 2.1) * 0.58;

        tmpWingOffset.set(-0.12 * owl.scale, 0.02 * owl.scale, 0.02 * owl.scale).applyQuaternion(dummy.quaternion);
        wingDummy.position.copy(dummy.position).add(tmpWingOffset);
        wingDummy.quaternion.copy(dummy.quaternion);
        wingDummy.rotateZ(flap);
        wingDummy.scale.setScalar(owl.scale);
        wingDummy.updateMatrix();
        owlLeftWingInst.setMatrixAt(i, wingDummy.matrix);

        tmpWingOffset.set(0.12 * owl.scale, 0.02 * owl.scale, 0.02 * owl.scale).applyQuaternion(dummy.quaternion);
        wingDummy.position.copy(dummy.position).add(tmpWingOffset);
        wingDummy.quaternion.copy(dummy.quaternion);
        wingDummy.rotateZ(-flap);
        wingDummy.scale.setScalar(owl.scale);
        wingDummy.updateMatrix();
        owlRightWingInst.setMatrixAt(i, wingDummy.matrix);
      }
      owlBodyInst.instanceMatrix.needsUpdate = true;
      owlBeakInst.instanceMatrix.needsUpdate = true;
      owlLeftWingInst.instanceMatrix.needsUpdate = true;
      owlRightWingInst.instanceMatrix.needsUpdate = true;

      // Rising 5-pointed Paper-Star Lanterns rising through citadel terraces & three rings
      const surge = 1 + magicEnvelope * 2.1;
      lanternMat.emissiveIntensity = 1.42 + magicEnvelope * 0.9;
      for (let i = 0; i < lanternCount; i++) {
        const meta = lanternMeta[i];
        const cycleY = ((meta.yOffset + time * meta.riseSpeed * surge) % 42.0) - 5.5;
        const spiral = meta.angle + time * 0.055 + cycleY * 0.025;
        const swayR = meta.radius + Math.sin(time * 0.8 + meta.swayPhase) * 0.85;
        dummy.position.set(Math.cos(spiral) * swayR, cycleY, Math.sin(spiral) * swayR);
        dummy.rotation.set(time * 0.3 + meta.swayPhase, spiral, 0);
        const heightFade = Math.min(1, (cycleY + 5.5) / 4.0) * Math.min(1, (36.5 - cycleY) / 5.0);
        dummy.scale.setScalar(meta.scale * Math.max(0.05, heightFade));
        dummy.updateMatrix();
        lanternInst.setMatrixAt(i, dummy.matrix);
      }
      lanternInst.instanceMatrix.needsUpdate = true;

      // Snowfall shader uniforms
      snowMat.uniforms.uTime.value = time;
      snowMat.uniforms.uMagicSwirl.value = magicEnvelope;
      tmpTint.set(snowTintHex);
      snowMat.uniforms.uTint.value.copy(tmpTint);

      // Update swirling chimney smoke plumes deterministically with zero allocations
      if (smokeMat && smokeSlots.length > 0) {
        smokeMat.uniforms.uTime.value = time;
        smokeMat.uniforms.uWarmthBoost.value = magicEnvelope;
        tmpTint.set(smokeTintHex);
        smokeMat.uniforms.uSmokeColor.value.copy(tmpTint);

        for (let i = 0; i < smokeSlots.length; i++) {
          const slot = smokeSlots[i];
          const emitter = effectiveEmitters[slot.emitterIdx];
          const age = (time * slot.rate * (1 + magicEnvelope * 0.28) + slot.phase01) % 1;
          const riseH = 11.2 * slot.heightScale * (1 + magicEnvelope * 0.2);
          const windPow = Math.pow(age, 1.32);
          const swirlX =
            Math.sin(age * 5.1 - time * 1.45 + slot.seed * 6.28) * (0.18 + age * 0.78);
          const swirlZ =
            Math.cos(age * 4.5 - time * 1.2 + slot.seed * 4.91) * (0.16 + age * 0.65);

          const i4 = i * 4;
          smokePosSize[i4] = emitter.x + windPow * 5.4 + swirlX;
          smokePosSize[i4 + 1] = emitter.y + age * riseH;
          smokePosSize[i4 + 2] = emitter.z - windPow * 2.4 + swirlZ;
          smokePosSize[i4 + 3] = (0.85 + Math.pow(age, 0.74) * 2.7) * (0.9 + slot.seed * 0.25);

          const i3 = i * 3;
          smokeMeta[i3] = age;
          smokeMeta[i3 + 1] = slot.seed;
          smokeMeta[i3 + 2] = 0.85 + magicEnvelope * 0.35;
        }
        smokePosSizeAttr.needsUpdate = true;
        smokeMetaAttr.needsUpdate = true;
      }
    },
  };
}
