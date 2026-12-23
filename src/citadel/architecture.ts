import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CitadelPbrTextures } from './textures';
import { CITADEL_LAYOUT } from './types';

const SHARED_MOUNTAIN_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
  metalness: 0.03,
});

export interface TreeLightMeta {
  basePos: THREE.Vector3;
  heightNorm: number;
  phase: number;
  baseColor: THREE.Color;
}

export interface CitadelArchitectureHandle {
  group: THREE.Group;
  starGroup: THREE.Group;
  starCoreMat: THREE.MeshStandardMaterial;
  godRaysGroup: THREE.Group;
  godRayMat: THREE.ShaderMaterial;
  starHalo: THREE.Sprite;
  treeLightsMesh: THREE.InstancedMesh;
  treeLightsMeta: TreeLightMeta[];
  ambientBulbsMesh: THREE.InstancedMesh;
  ambientBulbsCount: number;
  windowMat: THREE.MeshStandardMaterial;
  roseWindowMat: THREE.MeshStandardMaterial;
  clockMat: THREE.MeshStandardMaterial;
  chimneyEmberMat: THREE.MeshStandardMaterial;
  chimneyEmitters: THREE.Vector3[];
  groundedPinesCount: number;
  bellPivots: THREE.Object3D[];
  update: (time: number, magicProgress: number, auroraFactor: number, dawnFactor: number) => void;
}

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Sculpts a continuous jagged alpine snow-draped summit using slope & height vertex colors
 * so granite cliffs naturally grade into windswept snow crests (zero floating cap artifacts).
 */
function buildSculptedPeak(
  topRadius: number,
  bottomRadius: number,
  height: number,
  seed: number,
  _rockMat: THREE.Material,
  _snowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(
    Math.max(0.12, topRadius * 0.34),
    bottomRadius,
    height,
    22,
    12,
    false
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const yNorm = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
    if (r > 0.001) {
      const ang = Math.atan2(z, x);
      const ridge =
        Math.sin(ang * 5.0 + seed) * 0.16 +
        Math.cos(ang * 3.0 - yNorm * 4.2 + seed * 1.7) * 0.14 +
        (hash1(i * 0.37 + seed) - 0.5) * 0.07;
      // Subtle concave alpine flare widens mountain shoulders smoothly near slopes
      const shoulderFlare = 1 + Math.pow(1 - yNorm, 1.45) * 0.22;
      const taper = (1 + ridge * (1.0 - yNorm * 0.35)) * shoulderFlare;
      pos.setX(i, x * taper);
      pos.setZ(i, z * taper);
    }
    if (yNorm > 0.92) {
      // Raise central cap vertex into a crisp jagged apex rather than a flat disc
      const apexLift = r < 0.05 ? 0.55 : 0;
      pos.setY(i, y + Math.sin(x * 0.9 + seed) * 0.32 + apexLift);
    }
  }
  geo.computeVertexNormals();

  // Compute slope-and-elevation vertex colors (granite crags -> crisp frosty snow crests)
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const rockCol = new THREE.Color('#4f6790');
  const snowCol = new THREE.Color('#bfd4ef');
  const blendCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = (pos.getY(i) + height * 0.5) / height;
    const ny = Math.max(0, norm.getY(i));
    const snowMask = THREE.MathUtils.clamp((yNorm - 0.3) * 2.15 + ny * 0.72, 0, 1);
    blendCol.copy(rockCol).lerp(snowCol, snowMask * snowMask * (3 - 2 * snowMask));
    colors[i * 3] = blendCol.r;
    colors[i * 3 + 1] = blendCol.g;
    colors[i * 3 + 2] = blendCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const peakMesh = new THREE.Mesh(geo, SHARED_MOUNTAIN_MAT);
  peakMesh.castShadow = true;
  peakMesh.receiveShadow = true;
  g.add(peakMesh);

  return g;
}

/**
 * Adds a catenary holly evergreen garland + glowing fairy light positions between two points.
 */
function buildGarlandSpan(
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  pineMat: THREE.Material,
  berryMat: THREE.Material,
  bulbCollector: Array<{ pos: THREE.Vector3; hue: number }>
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
    if (i > 0 && i < segs && i % 2 === 0) {
      bulbCollector.push({ pos: p.clone().add(new THREE.Vector3(0, -0.14, 0)), hue: i * 0.7 });
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.14, 6, false), pineMat);
  tube.castShadow = true;
  g.add(tube);

  const mid = curve.getPoint(0.5);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), berryMat);
  berry.position.copy(mid).add(new THREE.Vector3(0, 0.08, 0.08));
  g.add(berry);

  return g;
}

/**
 * Adds a sweeping arched stone sky-bridge connecting two terrace elevations across the chasm,
 * complete with vaulted under-arch, supporting cliff piers, balustrades, holly garlands & candy lampposts.
 */
function buildSkyBridge(
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  stoneMat: THREE.Material,
  snowMat: THREE.Material,
  candyMat: THREE.Material,
  pineMat: THREE.Material,
  berryMat: THREE.Material,
  bulbCollector: Array<{ pos: THREE.Vector3; hue: number }>
): THREE.Group {
  const g = new THREE.Group();
  const delta = new THREE.Vector3().subVectors(end, start);
  const span = delta.length();
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const yaw = Math.atan2(delta.x, delta.z);

  const bridgePivot = new THREE.Group();
  bridgePivot.position.copy(mid);
  bridgePivot.rotation.y = yaw;
  g.add(bridgePivot);

  // Subtle upward cambered bridge deck composed of stone arch segments
  const segCount = 10;
  const segLen = span / segCount;
  const archRise = Math.min(1.4, span * 0.085);

  for (let i = 0; i < segCount; i++) {
    const t0 = i / segCount - 0.5;
    const t1 = (i + 1) / segCount - 0.5;
    const tm = (t0 + t1) * 0.5;
    const dy = (end.y - start.y) * tm + archRise * (1 - 4 * tm * tm);
    const localZ = tm * span;
    const pitch = -Math.atan2((end.y - start.y) / span - 8 * archRise * tm / span, 1);

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.52, segLen * 1.08),
      stoneMat
    );
    slab.position.set(0, dy - 0.25, localZ);
    slab.rotation.x = pitch;
    slab.castShadow = true;
    slab.receiveShadow = true;
    bridgePivot.add(slab);

    const snowDeck = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.86, 0.14, segLen * 1.06),
      snowMat
    );
    snowDeck.position.set(0, dy + 0.06, localZ);
    snowDeck.rotation.x = pitch;
    snowDeck.receiveShadow = true;
    bridgePivot.add(snowDeck);
  }

  // Twin graceful under-arch stone ribs + descending piers into the cloud chasm
  const archPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14 - 0.5;
    const yOff = (end.y - start.y) * t + archRise * (1 - 4 * t * t) - 0.45 - 1.9 * (4 * t * t);
    archPts.push(new THREE.Vector3(0, yOff, t * span));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  for (const side of [-1, 1]) {
    const rib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.34, 8, false), stoneMat);
    rib.position.x = side * (width * 0.44);
    rib.castShadow = true;
    rib.receiveShadow = true;
    bridgePivot.add(rib);
  }

  // Twin deep chasm support piers anchoring each bridge end
  for (const sideEnd of [-0.42, 0.42]) {
    const yTop = (end.y - start.y) * sideEnd + archRise * (1 - 4 * sideEnd * sideEnd) - 0.3;
    const pierH = Math.max(4, yTop - (CITADEL_LAYOUT.cloudSeaY - 4.0));
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.78, pierH, 1.35),
      stoneMat
    );
    pier.position.set(0, yTop - pierH * 0.5, sideEnd * span);
    pier.castShadow = true;
    pier.receiveShadow = true;
    bridgePivot.add(pier);
  }

  // Candy-cane lamp posts + stone balustrade pillars + draped garlands
  const postCount = Math.max(3, Math.round(span / 3.4));
  const worldMat = new THREE.Matrix4();
  bridgePivot.updateMatrixWorld(true);

  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4cf',
    emissive: '#ffb84d',
    emissiveIntensity: 2.35,
    roughness: 0.25,
  });

  for (const side of [-1, 1]) {
    const sideX = side * (width * 0.46);
    const postPositions: THREE.Vector3[] = [];
    for (let i = 0; i <= postCount; i++) {
      const tm = i / postCount - 0.5;
      const dy = (end.y - start.y) * tm + archRise * (1 - 4 * tm * tm);
      const localZ = tm * span;
      postPositions.push(new THREE.Vector3(sideX, dy + 0.85, localZ));

      const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 0.36), stoneMat);
      baluster.position.set(sideX, dy + 0.5, localZ);
      baluster.castShadow = true;
      bridgePivot.add(baluster);

      if (i % 2 === 1 && i < postCount) {
        // Candy-cane lamp post
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 2.25, 10),
          candyMat
        );
        pole.position.set(sideX, dy + 2.1, localZ);
        pole.castShadow = true;
        bridgePivot.add(pole);

        const lantern = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 1),
          lanternBulbMat
        );
        lantern.position.set(sideX, dy + 3.25, localZ);
        bridgePivot.add(lantern);

        // Register world bulb coordinate
        const worldBulb = lantern.position.clone().applyMatrix4(
          worldMat.compose(
            bridgePivot.position,
            new THREE.Quaternion().setFromEuler(bridgePivot.rotation),
            bridgePivot.scale
          )
        );
        bulbCollector.push({ pos: worldBulb, hue: i * 1.1 + side });
      }
    }

    for (let i = 0; i < postPositions.length - 1; i++) {
      const p0 = postPositions[i];
      const p1 = postPositions[i + 1];
      const worldP0 = p0.clone().applyMatrix4(
        new THREE.Matrix4().compose(
          bridgePivot.position,
          new THREE.Quaternion().setFromEuler(bridgePivot.rotation),
          bridgePivot.scale
        )
      );
      const worldP1 = p1.clone().applyMatrix4(
        new THREE.Matrix4().compose(
          bridgePivot.position,
          new THREE.Quaternion().setFromEuler(bridgePivot.rotation),
          bridgePivot.scale
        )
      );
      g.add(buildGarlandSpan(worldP0, worldP1, 0.28, pineMat, berryMat, bulbCollector));
    }
  }

  return g;
}

interface ChimneySpec {
  x: number;
  baseY: number;
  topY: number;
  z: number;
  width: number;
  twinFlues?: boolean;
}

/**
 * Builds an Old-World brick & carved stone chimney anchored into a steep roof,
 * crowned with snow-dusted cornice molding, terracotta flue pots, warm hearth ember,
 * and an exact world-space emitter socket for dynamic smoke plumes.
 */
function buildChimneyUnit(
  spec: ChimneySpec,
  brickMat: THREE.Material,
  stoneMat: THREE.Material,
  snowMat: THREE.Material,
  potMat: THREE.Material,
  emberMat: THREE.Material,
  emitterSockets: THREE.Object3D[]
): THREE.Group {
  const ch = new THREE.Group();
  ch.position.set(spec.x, 0, spec.z);

  const potH = 0.62;
  const corniceH = 0.28;
  const shaftTopY = spec.topY - potH - corniceH;
  const shaftH = Math.max(1.2, shaftTopY - spec.baseY);

  // Tapered hearth brick body extending deep below roof tiles
  const shaftW = spec.twinFlues ? spec.width * 1.38 : spec.width;
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW, shaftH, spec.width),
    brickMat
  );
  shaft.position.y = spec.baseY + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  ch.add(shaft);

  // Carved stone cornice molding + snow cap ledge
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW + 0.34, corniceH, spec.width + 0.34),
    stoneMat
  );
  cornice.position.y = shaftTopY + corniceH * 0.5;
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  ch.add(cornice);

  const snowLedge = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW + 0.28, 0.14, spec.width + 0.28),
    snowMat
  );
  snowLedge.position.y = shaftTopY + corniceH + 0.06;
  snowLedge.receiveShadow = true;
  ch.add(snowLedge);

  // Terracotta flue pots + glowing cozy hearth ember throat
  const potOffsetsX = spec.twinFlues ? [-spec.width * 0.32, spec.width * 0.32] : [0];
  potOffsetsX.forEach((px, idx) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, potH, 10),
      potMat
    );
    pot.position.set(px, shaftTopY + corniceH + potH * 0.5, 0);
    pot.castShadow = true;
    ch.add(pot);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.14, 10),
      potMat
    );
    rim.position.set(px, spec.topY - 0.05, 0);
    ch.add(rim);

    const ember = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), emberMat);
    ember.rotation.x = -Math.PI / 2;
    ember.position.set(px, spec.topY + 0.025, 0);
    ch.add(ember);

    // Emit smoke plume from center of single flue or primary twin flue
    if (idx === 0) {
      const socket = new THREE.Object3D();
      socket.position.set(spec.twinFlues ? 0 : px, spec.topY + 0.12, 0);
      ch.add(socket);
      emitterSockets.push(socket);
    }
  });

  return ch;
}

/**
 * Constructs a steep gabled Nordic-Gothic Christmas Hall wing / central hall roof module
 * with glazed slate tiles, overhanging snow caps, timber brackets, and icicles.
 */
function buildGabledHallVolume(
  width: number,
  wallHeight: number,
  depth: number,
  roofHeight: number,
  slateMat: THREE.Material,
  stoneMat: THREE.Material,
  snowMat: THREE.Material,
  timberMat: THREE.Material,
  goldMat: THREE.Material,
  windowMat: THREE.Material,
  icicleTransforms: THREE.Matrix4[],
  windowTransforms: { pos: [number, number, number]; rotY: number; scale: [number, number] }[]
): THREE.Group {
  const g = new THREE.Group();

  // Ashlar masonry wall block
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, depth), stoneMat);
  body.position.y = wallHeight * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Exposed Nordic timber frame posts & corbel brackets
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 0, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallHeight + 0.1, 0.32), timberMat);
      post.position.set(sx * (width * 0.49), wallHeight * 0.5, sz * (depth * 0.46));
      post.castShadow = true;
      g.add(post);
    }
  }
  const beltBeam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.32, depth + 0.24), timberMat);
  beltBeam.position.y = wallHeight;
  g.add(beltBeam);

  // Triangular gable stone infill front & back
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-width * 0.5, 0);
  gableShape.lineTo(0, roofHeight);
  gableShape.lineTo(width * 0.5, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: depth * 0.96,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -depth * 0.48);
  const gable = new THREE.Mesh(gableGeo, stoneMat);
  gable.position.y = wallHeight;
  gable.castShadow = true;
  gable.receiveShadow = true;
  g.add(gable);

  // Steep pitched glazed slate roof slopes (left + right overhangs)
  const slopeAngle = Math.atan2(roofHeight, width * 0.52);
  const slopeLen = Math.hypot(width * 0.56, roofHeight) + 0.55;
  const roofDepth = depth + 1.1;

  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.28, roofDepth), slateMat);
    slope.position.set(side * (width * 0.265), wallHeight + roofHeight * 0.48, 0);
    slope.rotation.z = -side * slopeAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);

    // Snow blanket atop slate roof (capped slightly inset so colorful eaves gleam)
    const snowRoof = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen * 0.94, 0.2, roofDepth * 0.96),
      snowMat
    );
    snowRoof.position.set(side * (width * 0.265), wallHeight + roofHeight * 0.48 + 0.2, 0);
    snowRoof.rotation.z = -side * slopeAngle;
    snowRoof.receiveShadow = true;
    g.add(snowRoof);

    // Eave icicles along front and rear edge
    const eaveX = side * (width * 0.54);
    const eaveY = wallHeight - 0.14;
    for (let iz = -depth * 0.45; iz <= depth * 0.45; iz += 0.95) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(eaveX, eaveY - 0.22, iz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
        new THREE.Vector3(0.08, 0.36 + hash1(iz * 3.1 + side) * 0.32, 0.08)
      );
      icicleTransforms.push(m);
    }
  }

  // Gilded ridge crest + twin spire finials
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, roofDepth + 0.1), goldMat);
  ridge.position.y = wallHeight + roofHeight + 0.1;
  g.add(ridge);

  for (const rz of [-depth * 0.42, depth * 0.42]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.35, 8), goldMat);
    finial.position.set(0, wallHeight + roofHeight + 0.72, rz);
    g.add(finial);
  }

  // Place warm arched mullioned windows cleanly outside masonry faces
  for (const win of windowTransforms) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(win.scale[0], win.scale[1]), windowMat);
    pane.position.set(...win.pos);
    pane.rotation.y = win.rotY;
    g.add(pane);
  }

  return g;
}

/**
 * Builds the entire North Pole Sky Citadel architectural complex, jagged peaks,
 * 6 satellite spires with frosted pines, triple-tiered Grand Santa Hall, Great Christmas Tree,
 * two Octagonal Clock-and-Bell Towers, Arched Sky-Bridges, and Wreath Gate.
 */
export function buildCitadelArchitecture(
  textures: CitadelPbrTextures
): CitadelArchitectureHandle {
  const group = new THREE.Group();
  const icicleLocalTransforms: THREE.Matrix4[] = [];
  const bulbCollector: Array<{ pos: THREE.Vector3; hue: number }> = [];
  const bellPivots: THREE.Object3D[] = [];
  const chimneyEmitterSockets: THREE.Object3D[] = [];

  // Calibrated PBR Materials (Snow brightness capped well below bloom threshold >= 0.88)
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    normalMap: textures.stoneNormal,
    roughnessMap: textures.stoneRough,
    roughness: 0.84,
    metalness: 0.05,
    color: '#dfe9f8',
  });

  const snowMat = new THREE.MeshStandardMaterial({
    map: textures.snowMap,
    normalMap: textures.snowNormal,
    roughnessMap: textures.snowRough,
    roughness: 0.8,
    metalness: 0.02,
    color: '#cedef4',
  });

  const graniteMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    normalMap: textures.stoneNormal,
    roughness: 0.88,
    metalness: 0.04,
    color: '#6c84ab',
  });

  const slateRedMat = new THREE.MeshStandardMaterial({
    map: textures.slateRedMap,
    normalMap: textures.slateNormal,
    roughnessMap: textures.slateRough,
    roughness: 0.36,
    metalness: 0.14,
  });

  const slateGreenMat = new THREE.MeshStandardMaterial({
    map: textures.slateGreenMap,
    normalMap: textures.slateNormal,
    roughnessMap: textures.slateRough,
    roughness: 0.38,
    metalness: 0.14,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.timberMap,
    normalMap: textures.timberNormal,
    roughness: 0.72,
    metalness: 0.06,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.goldMap,
    normalMap: textures.goldNormal,
    roughness: 0.24,
    metalness: 0.88,
    color: '#f2c768',
  });

  const candyMat = new THREE.MeshStandardMaterial({
    map: textures.candyMap,
    roughness: 0.34,
    metalness: 0.08,
  });

  const pineMat = new THREE.MeshStandardMaterial({
    color: '#226643',
    roughness: 0.82,
    metalness: 0.04,
  });

  const berryMat = new THREE.MeshStandardMaterial({
    color: '#c8202f',
    roughness: 0.28,
    metalness: 0.12,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    map: textures.windowMap,
    emissiveMap: textures.windowEmissive,
    emissive: new THREE.Color('#ffbe5c'),
    emissiveIntensity: 1.48,
    roughness: 0.22,
  });

  const roseWindowMat = new THREE.MeshStandardMaterial({
    map: textures.roseWindowMap,
    emissiveMap: textures.roseWindowEmissive,
    emissive: new THREE.Color('#ffd074'),
    emissiveIntensity: 1.58,
    roughness: 0.2,
  });

  const clockMat = new THREE.MeshStandardMaterial({
    map: textures.clockFaceMap,
    emissiveMap: textures.clockFaceMap,
    emissive: new THREE.Color('#ffca6e'),
    emissiveIntensity: 1.12,
    roughness: 0.3,
  });

  const hearthBrickMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    normalMap: textures.stoneNormal,
    roughnessMap: textures.stoneRough,
    color: '#9c432b',
    roughness: 0.84,
    metalness: 0.04,
  });

  const terracottaPotMat = new THREE.MeshStandardMaterial({
    color: '#b45236',
    roughness: 0.62,
    metalness: 0.08,
  });

  const chimneyEmberMat = new THREE.MeshStandardMaterial({
    color: '#ffaa58',
    emissive: new THREE.Color('#ff842e'),
    emissiveIntensity: 1.25,
    roughness: 0.3,
  });

  // 1. CENTRAL SNOW PEAK & GRAND STEPPED CITADEL TERRACES
  const mainPeak = buildSculptedPeak(11.4, 21.5, 29.0, 1.3, graniteMat, snowMat);
  mainPeak.position.set(0, -14.8, -4.5);
  group.add(mainPeak);

  // Towering Jagged Alpine Summit directly behind Grand Santa Hall (sunk deep past cloud sea)
  const rearSummit = buildSculptedPeak(2.0, 10.6, 30.0, 7.9, graniteMat, snowMat);
  rearSummit.position.set(
    CITADEL_LAYOUT.rearSummitPos[0],
    0.45,
    CITADEL_LAYOUT.rearSummitPos[2]
  );
  group.add(rearSummit);

  // Upper Citadel Plaza (y = 0, z = -6.5)
  const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 12.2, 2.2, 24), stoneMat);
  upperDeck.position.set(0, -1.1, -6.2);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  group.add(upperDeck);

  const upperSnow = new THREE.Mesh(new THREE.CylinderGeometry(10.65, 10.8, 0.22, 24), snowMat);
  upperSnow.position.set(0, 0.06, -6.2);
  upperSnow.receiveShadow = true;
  group.add(upperSnow);

  // Middle Great Tree Esplanade (y = -1.8, z = 5.2)
  const treeDeck = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 13.6, 3.2, 28), stoneMat);
  treeDeck.position.set(0, -3.4, 5.2);
  treeDeck.castShadow = true;
  treeDeck.receiveShadow = true;
  group.add(treeDeck);

  const treeSnow = new THREE.Mesh(new THREE.CylinderGeometry(11.85, 12.0, 0.22, 28), snowMat);
  treeSnow.position.set(0, -1.72, 5.2);
  treeSnow.receiveShadow = true;
  group.add(treeSnow);

  // Circular Tree Plinth / Carved Stone Parapet
  const treePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.1, 0.65, 16), stoneMat);
  treePlinth.position.set(0, -1.48, 5.2);
  treePlinth.receiveShadow = true;
  group.add(treePlinth);

  // Grand Sweeping Stone Staircase descending from Upper Plaza (y = 0) to Tree Esplanade (y = -1.8)
  for (let s = 0; s < 6; s++) {
    const t = s / 5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.8), stoneMat);
    step.position.set(0, -t * 1.65 - 0.16, -1.1 + t * 2.1);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  // Esplanade Perimeter Carved Balustrades + Holly Garlands + Fairy Lights
  const balusterPosts: THREE.Vector3[] = [];
  for (let i = 0; i < 14; i++) {
    const ang = -Math.PI * 0.72 + (i / 13) * Math.PI * 1.44;
    if (Math.abs(ang) < 0.24) continue; // Leave bridge gap cleanly open in front!
    const px = Math.sin(ang) * 11.4;
    const pz = 5.2 + Math.cos(ang) * 11.4;
    const p = new THREE.Vector3(px, -1.25, pz);
    balusterPosts.push(p);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.45), stoneMat);
    post.position.set(px, -1.28, pz);
    post.castShadow = true;
    group.add(post);

    const capSnow = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), snowMat);
    capSnow.scale.y = 0.55;
    capSnow.position.set(px, -0.66, pz);
    group.add(capSnow);
  }
  for (let i = 0; i < balusterPosts.length - 1; i++) {
    if (balusterPosts[i].distanceTo(balusterPosts[i + 1]) < 4.5) {
      group.add(
        buildGarlandSpan(
          balusterPosts[i].clone().setY(-0.9),
          balusterPosts[i + 1].clone().setY(-0.9),
          0.32,
          pineMat,
          berryMat,
          bulbCollector
        )
      );
    }
  }

  // Foreground Wreath Gate Terrace (anchored deep below cloud sea so bottom never peeks) + Snow Approach Stairs
  const gateTerrace = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 8.2, 12.0, 18), stoneMat);
  gateTerrace.position.set(0, -10.4, 20.6);
  gateTerrace.castShadow = true;
  gateTerrace.receiveShadow = true;
  group.add(gateTerrace);

  const gateSnow = new THREE.Mesh(new THREE.CylinderGeometry(5.55, 5.7, 0.22, 18), snowMat);
  gateSnow.position.set(0, -4.34, 20.6);
  gateSnow.receiveShadow = true;
  group.add(gateSnow);

  for (let s = 0; s < 6; s++) {
    const stair = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 0.72), stoneMat);
    stair.position.set(0, -4.55 - s * 0.36, 22.4 + s * 0.65);
    stair.receiveShadow = true;
    group.add(stair);
  }

  // 2. GRAND WREATH GATE (Foreground Portal)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(
    CITADEL_LAYOUT.wreathGatePos[0],
    CITADEL_LAYOUT.wreathGatePos[1],
    CITADEL_LAYOUT.wreathGatePos[2]
  );
  group.add(gateGroup);

  for (const sx of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.55, 6.2, 1.55), stoneMat);
    pylon.position.set(sx * 3.1, 3.1, 0);
    pylon.castShadow = true;
    pylon.receiveShadow = true;
    gateGroup.add(pylon);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 4), slateRedMat);
    roof.position.set(sx * 3.1, 7.3, 0);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    gateGroup.add(roof);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.5, 10), candyMat);
    lamp.position.set(sx * 3.9, 1.4, 0.85);
    gateGroup.add(lamp);

    bulbCollector.push({
      pos: new THREE.Vector3(sx * 3.9, -4.4 + 2.35, 20.85),
      hue: sx + 2,
    });
  }

  // Overhead Sculpted Evergreen Wreath Arch + Crimson Bow
  const wreathArch = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.62, 12, 32, Math.PI),
    pineMat
  );
  wreathArch.position.set(0, 5.2, 0);
  wreathArch.castShadow = true;
  gateGroup.add(wreathArch);

  const gateRibbonRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.66, 8, 28, Math.PI),
    goldMat
  );
  gateRibbonRing.scale.set(1.01, 1.01, 0.3);
  gateRibbonRing.position.set(0, 5.2, 0);
  gateGroup.add(gateRibbonRing);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), berryMat);
  bowKnot.position.set(0, 8.45, 0.45);
  gateGroup.add(bowKnot);
  for (const bx of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.16, 8, 16), berryMat);
    loop.position.set(bx * 0.65, 8.55, 0.45);
    loop.rotation.z = bx * 0.35;
    gateGroup.add(loop);
  }
  const gateBell = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 14), goldMat);
  gateBell.position.set(0, 7.65, 0);
  gateGroup.add(gateBell);

  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI;
    bulbCollector.push({
      pos: new THREE.Vector3(Math.cos(a) * 3.15, -4.4 + 5.2 + Math.sin(a) * 3.15, 0.56 + 20.0),
      hue: i * 0.85,
    });
  }

  // 3. SOARING ARCHED STONE SKY-BRIDGES
  group.add(
    buildSkyBridge(
      new THREE.Vector3(0, -4.2, 18.8),
      new THREE.Vector3(0, -1.8, 13.8),
      3.8,
      stoneMat,
      snowMat,
      candyMat,
      pineMat,
      berryMat,
      bulbCollector
    )
  );
  // Left & Right Bridges connecting Upper Plaza to Bell Towers
  for (const side of [-1, 1]) {
    group.add(
      buildSkyBridge(
        new THREE.Vector3(side * 9.8, -0.9, -2.5),
        new THREE.Vector3(side * 17.0, -1.5, 1.5),
        2.9,
        stoneMat,
        snowMat,
        candyMat,
        pineMat,
        berryMat,
        bulbCollector
      )
    );
  }

  // 4. MONUMENTAL GRAND SANTA HALL + TOY WORKSHOP WINGS
  const hallGroup = new THREE.Group();
  hallGroup.position.set(...CITADEL_LAYOUT.hallCenter);
  group.add(hallGroup);

  // Lower Grand Hall Base (Triple-Tiered Nordic-Gothic Massing)
  const lowerHall = buildGabledHallVolume(
    11.4,
    5.4,
    8.0,
    5.6,
    slateRedMat,
    stoneMat,
    snowMat,
    timberMat,
    goldMat,
    windowMat,
    icicleLocalTransforms,
    [
      { pos: [-3.4, 2.8, 4.04], rotY: 0, scale: [1.35, 2.2] },
      { pos: [3.4, 2.8, 4.04], rotY: 0, scale: [1.35, 2.2] },
      { pos: [-3.4, 2.8, -4.04], rotY: Math.PI, scale: [1.35, 2.2] },
      { pos: [3.4, 2.8, -4.04], rotY: Math.PI, scale: [1.35, 2.2] },
    ]
  );
  hallGroup.add(lowerHall);

  // Chimney 1: Grand Red-Gable Hearth Chimney on lower left-rear roof slope
  lowerHall.add(
    buildChimneyUnit(
      { x: -4.15, baseY: 4.2, topY: 10.65, z: -1.85, width: 1.05, twinFlues: true },
      hearthBrickMat,
      stoneMat,
      snowMat,
      terracottaPotMat,
      chimneyEmberMat,
      chimneyEmitterSockets
    )
  );

  // Tier 2 Cross-Gable Choir Hall
  const midHall = buildGabledHallVolume(
    7.6,
    3.8,
    5.4,
    4.6,
    slateGreenMat,
    stoneMat,
    snowMat,
    timberMat,
    goldMat,
    windowMat,
    icicleLocalTransforms,
    [
      { pos: [-1.8, 1.9, 2.74], rotY: 0, scale: [1.05, 1.65] },
      { pos: [1.8, 1.9, 2.74], rotY: 0, scale: [1.05, 1.65] },
    ]
  );
  midHall.position.y = 4.6;
  hallGroup.add(midHall);

  // Chimney 2: Tall Twin-Flue Citadel Hearth Chimney rising beside upper Spire
  midHall.add(
    buildChimneyUnit(
      { x: 2.25, baseY: 3.1, topY: 9.65, z: -1.15, width: 0.98, twinFlues: true },
      hearthBrickMat,
      stoneMat,
      snowMat,
      terracottaPotMat,
      chimneyEmberMat,
      chimneyEmitterSockets
    )
  );

  // Tier 3 Crown Lantern Spire above Hall
  const hallSpireGroup = new THREE.Group();
  hallSpireGroup.position.y = 10.6;
  const lanternDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 2.8, 8), stoneMat);
  lanternDrum.castShadow = true;
  hallSpireGroup.add(lanternDrum);
  const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.6, 8), slateRedMat);
  spireRoof.position.y = 3.2;
  spireRoof.castShadow = true;
  hallSpireGroup.add(spireRoof);
  const spireFinial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldMat);
  spireFinial.position.y = 5.25;
  hallSpireGroup.add(spireFinial);
  hallGroup.add(hallSpireGroup);

  // Candy-Striped Entrance Columns & Glowing Arch Doorway + Rose Window
  for (const sx of [-1.45, 1.45]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 3.8, 12), candyMat);
    col.position.set(sx, 1.9, 4.32);
    col.castShadow = true;
    hallGroup.add(col);
  }
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.1), windowMat);
  doorway.position.set(0, 1.55, 4.04);
  hallGroup.add(doorway);

  const porticoRoof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.6, 4), slateGreenMat);
  porticoRoof.position.set(0, 4.35, 4.25);
  porticoRoof.rotation.y = Math.PI / 4;
  hallGroup.add(porticoRoof);

  // Grand Illuminated Gothic Rose Window centered in upper facade facing the Tree!
  const roseMesh = new THREE.Mesh(new THREE.CircleGeometry(1.45, 24), roseWindowMat);
  roseMesh.position.set(0, 7.35, 2.76);
  hallGroup.add(roseMesh);
  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 10, 24), goldMat);
  roseFrame.position.set(0, 7.35, 2.77);
  hallGroup.add(roseFrame);

  // Symmetrical Toy-Workshop Wings (Gingerbread Gables + Cozy Hearth Chimneys)
  for (const side of [-1, 1]) {
    const wing = buildGabledHallVolume(
      4.4,
      4.2,
      5.2,
      3.4,
      slateGreenMat,
      stoneMat,
      snowMat,
      timberMat,
      goldMat,
      windowMat,
      icicleLocalTransforms,
      [
        { pos: [-1.0, 2.1, 2.64], rotY: 0, scale: [1.05, 1.5] },
        { pos: [1.0, 2.1, 2.64], rotY: 0, scale: [1.05, 1.5] },
      ]
    );
    wing.add(
      buildChimneyUnit(
        { x: side * 1.15, baseY: 3.3, topY: 8.65, z: -0.7, width: 0.86, twinFlues: false },
        hearthBrickMat,
        stoneMat,
        snowMat,
        terracottaPotMat,
        chimneyEmberMat,
        chimneyEmitterSockets
      )
    );
    wing.position.set(side * 7.4, 0, 1.0);
    wing.rotation.y = side * 0.24;
    hallGroup.add(wing);
  }

  // 5. TWO OCTAGONAL CLOCK-AND-BELL TOWERS ON SATELLITE PEAKS
  for (const [tx, ty, tz] of CITADEL_LAYOUT.bellTowerCoords) {
    const towerRock = buildSculptedPeak(4.6, 8.6, 22.0, tx * 0.7, graniteMat, snowMat);
    towerRock.position.set(tx, ty - 10.4, tz);
    group.add(towerRock);

    const tower = new THREE.Group();
    tower.position.set(tx, ty, tz);
    group.add(tower);

    const footing = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.65, 1.4, 8), stoneMat);
    footing.position.y = -0.35;
    footing.castShadow = true;
    footing.receiveShadow = true;
    tower.add(footing);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.05, 1.8, 8), stoneMat);
    base.position.y = 0.9;
    base.castShadow = true;
    base.receiveShadow = true;
    tower.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.4, 9.2, 8), stoneMat);
    shaft.position.y = 6.4;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    tower.add(shaft);

    // 4 Glowing Roman Clock Faces at shaft top
    for (let cf = 0; cf < 4; cf++) {
      const ang = (cf / 4) * Math.PI * 2;
      const clock = new THREE.Mesh(new THREE.CircleGeometry(0.88, 20), clockMat);
      clock.position.set(Math.sin(ang) * 2.12, 9.6, Math.cos(ang) * 2.12);
      clock.rotation.y = ang;
      tower.add(clock);
    }

    // Open Belfry Cage Columns & Animated Swinging Golden Christmas Bell
    for (let c = 0; c < 8; c++) {
      const ang = (c / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 6), stoneMat);
      post.position.set(Math.sin(ang) * 1.75, 12.7, Math.cos(ang) * 1.75);
      tower.add(post);
    }

    const bellPivot = new THREE.Group();
    bellPivot.position.set(0, 13.7, 0);
    const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 16, 1, false), goldMat);
    bellBody.position.y = -0.65;
    bellPivot.add(bellBody);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), goldMat);
    clapper.position.y = -1.25;
    bellPivot.add(clapper);
    tower.add(bellPivot);
    bellPivots.push(bellPivot);

    // Tall Octagonal Spire Roof + Finial
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 5.2, 8), slateRedMat);
    towerRoof.position.y = 17.0;
    towerRoof.castShadow = true;
    tower.add(towerRoof);

    const towerFinial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), goldMat);
    towerFinial.position.y = 19.75;
    tower.add(towerFinial);
  }

  // 6. SATELLITE FROSTED ROCK SPIRES + OUTER DISTANT MOUNTAINS + RAYCAST-GROUNDED PINES
  const pinePositions: Array<{ pos: THREE.Vector3; minY: number; scale: number }> = [];
  const pineRaycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const footprintOffsets: Array<[number, number]> = [
    [0.52, 0],
    [-0.52, 0],
    [0, 0.52],
    [0, -0.52],
  ];

  const trySnapPineOnTerrain = (
    px: number,
    pz: number,
    scale: number,
    targets: THREE.Object3D[]
  ): void => {
    rayOrigin.set(px, 34, pz);
    pineRaycaster.set(rayOrigin, rayDown);
    const centerHits = pineRaycaster.intersectObjects(targets, true);
    if (centerHits.length === 0) return;
    const hitY = centerHits[0].point.y;
    if (hitY < CITADEL_LAYOUT.cloudSeaY + 1.1) return;

    // Probe 4 downhill/perimeter points around the pine skirt so no edge ever hovers over air
    let minHitY = hitY;
    for (const [ox, oz] of footprintOffsets) {
      rayOrigin.set(px + ox * scale, 34, pz + oz * scale);
      pineRaycaster.set(rayOrigin, rayDown);
      const edgeHits = pineRaycaster.intersectObjects(targets, true);
      if (edgeHits.length === 0) return;
      if (edgeHits[0].point.y < minHitY) {
        minHitY = edgeHits[0].point.y;
      }
    }

    if (hitY - minHitY > 1.75 * scale) return;
    pinePositions.push({ pos: new THREE.Vector3(px, hitY, pz), minY: minHitY, scale });
  };

  group.updateMatrixWorld(true);
  CITADEL_LAYOUT.satelliteSpires.forEach(([sx, sy, sz, h], idx) => {
    const crag = buildSculptedPeak(1.05, 6.8, h + 15.0, idx * 2.1 + 3.4, graniteMat, snowMat);
    crag.position.set(sx, sy + (h - 15.0) * 0.5, sz);
    group.add(crag);
    crag.updateMatrixWorld(true);

    // Place alpine pines strictly anchored onto the lower-mid mountain shoulders via 5-point raycast
    for (let t = 0; t < 5; t++) {
      const ang = (t / 5) * Math.PI * 2 + idx * 0.85;
      const dist = 1.9 + hash1(idx * 5 + t) * 1.45;
      trySnapPineOnTerrain(
        sx + Math.cos(ang) * dist,
        sz + Math.sin(ang) * dist,
        0.64 + hash1(t * 9 + idx) * 0.34,
        [crag]
      );
    }
  });

  // Far Alpine Mountain Ring deeply rooted below lowest cloud layer (r = 56..82, skip shadows for 60fps)
  for (let m = 0; m < 18; m++) {
    const ang = (m / 18) * Math.PI * 2 + 0.14;
    const rad = 56 + hash1(m * 3.1) * 24;
    const mh = 28 + hash1(m * 7.3) * 24;
    const mPeak = buildSculptedPeak(2.4, 13.5, mh, m * 1.9, graniteMat, snowMat);
    mPeak.position.set(
      Math.cos(ang) * rad,
      CITADEL_LAYOUT.cloudSeaY + mh * 0.14 - 3.5,
      Math.sin(ang) * rad
    );
    mPeak.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).castShadow = false;
      }
    });
    group.add(mPeak);
  }

  // Grounded Frosted Pines around Rear Summit Flanks (only where 5-point terrain footprint supports them)
  rearSummit.updateMatrixWorld(true);
  mainPeak.updateMatrixWorld(true);
  for (let t = 0; t < 12; t++) {
    const ang = Math.PI * 0.68 + (t / 11) * Math.PI * 1.64;
    const dist = 3.8 + hash1(t * 3.7) * 2.5;
    const px = CITADEL_LAYOUT.rearSummitPos[0] + Math.cos(ang) * dist;
    const pz = CITADEL_LAYOUT.rearSummitPos[2] + Math.sin(ang) * dist;
    // Keep clear of Grand Santa Hall & bridges while hugging rear/side cliffs
    if (pz > -14.8 && Math.abs(px) < 9.2) continue;
    trySnapPineOnTerrain(px, pz, 0.72 + hash1(t) * 0.36, [rearSummit, mainPeak]);
  }

  const pineCount = Math.max(1, pinePositions.length);
  const pineTrunkGeo = new THREE.CylinderGeometry(0.15, 0.25, 1.0, 6);
  const pineGeo = new THREE.ConeGeometry(0.9, 2.8, 7);
  const pineSnowCapGeo = new THREE.ConeGeometry(0.7, 1.45, 7);
  const pineTrunkInst = new THREE.InstancedMesh(pineTrunkGeo, timberMat, pineCount);
  const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, pineCount);
  const pineSnowInst = new THREE.InstancedMesh(pineSnowCapGeo, snowMat, pineCount);
  pineInst.castShadow = true;
  const dummy = new THREE.Object3D();
  pinePositions.forEach((p, idx) => {
    const rotY = hash1(idx) * Math.PI;
    const slopeDrop = Math.max(0, p.pos.y - p.minY);
    const trunkTopY = p.pos.y + 0.35 * p.scale;
    const trunkBottomY = p.minY - 0.65;
    const trunkH = Math.max(1.2, trunkTopY - trunkBottomY);

    // Embed sturdy wooden trunk all the way below downhill terrain minimum
    dummy.position.set(p.pos.x, (trunkTopY + trunkBottomY) * 0.5, p.pos.z);
    dummy.scale.set(p.scale, trunkH, p.scale);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(idx, dummy.matrix);

    // Set foliage skirt low enough to conceal trunk attachment smoothly on slopes
    const foliageBaseY = p.pos.y - Math.min(0.45, slopeDrop * 0.45);
    dummy.position.set(p.pos.x, foliageBaseY + 1.25 * p.scale, p.pos.z);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    pineInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.pos.x, foliageBaseY + 2.05 * p.scale, p.pos.z);
    dummy.scale.setScalar(p.scale * 0.94);
    dummy.updateMatrix();
    pineSnowInst.setMatrixAt(idx, dummy.matrix);
  });
  group.add(pineTrunkInst, pineInst, pineSnowInst);

  // 7. THE GREAT CHRISTMAS TREE (Visual Heart of the Citadel at (0, -1.8, 5.2))
  const treeGroup = new THREE.Group();
  treeGroup.position.set(...CITADEL_LAYOUT.treePos);
  group.add(treeGroup);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.95, 2.4, 10),
    timberMat
  );
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tierCount = 9;
  const baubleMatricesGold: THREE.Matrix4[] = [];
  const baubleMatricesRed: THREE.Matrix4[] = [];
  const treeLightsMeta: TreeLightMeta[] = [];

  for (let tier = 0; tier < tierCount; tier++) {
    const t = tier / (tierCount - 1);
    const radius = 4.45 * (1 - t * 0.78);
    const tierH = 2.45 * (1 - t * 0.35);
    const yBase = 1.5 + t * 9.8;

    const firTier = new THREE.Mesh(new THREE.ConeGeometry(radius, tierH, 16), pineMat);
    firTier.position.y = yBase;
    firTier.rotation.y = tier * 0.42;
    firTier.castShadow = true;
    firTier.receiveShadow = true;
    treeGroup.add(firTier);

    const snowSkirt = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.88, tierH * 0.42, 16),
      snowMat
    );
    snowSkirt.position.y = yBase + tierH * 0.3;
    snowSkirt.rotation.y = tier * 0.42;
    snowSkirt.receiveShadow = true;
    treeGroup.add(snowSkirt);

    // Baubles around tier rim
    const baubleN = Math.max(4, Math.round(12 * (1 - t * 0.55)));
    for (let b = 0; b < baubleN; b++) {
      const ang = (b / baubleN) * Math.PI * 2 + tier * 0.55;
      const bx = Math.cos(ang) * (radius * 0.86);
      const bz = Math.sin(ang) * (radius * 0.86);
      const by = yBase - tierH * 0.34;
      const mat = new THREE.Matrix4().compose(
        new THREE.Vector3(bx, by, bz),
        new THREE.Quaternion(),
        new THREE.Vector3().setScalar(0.24 - t * 0.08)
      );
      if ((b + tier) % 2 === 0) baubleMatricesGold.push(mat);
      else baubleMatricesRed.push(mat);
    }
  }

  // Dual Spiralling Golden Garland + Emissive Fairy Light Strand up the Great Tree
  const spiralPts: THREE.Vector3[] = [];
  const lightCount = 190;
  for (let i = 0; i <= lightCount; i++) {
    const hNorm = i / lightCount;
    const angle = hNorm * Math.PI * 2 * 7.5;
    const rad = (4.55 * (1 - hNorm * 0.84)) + 0.14;
    const y = 1.15 + hNorm * 11.15;
    const p = new THREE.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
    spiralPts.push(p);

    if (i < lightCount) {
      const paletteChoice = i % 4;
      const baseColor =
        paletteChoice === 0
          ? new THREE.Color('#ffd97a')
          : paletteChoice === 1
            ? new THREE.Color('#ff8e53')
            : paletteChoice === 2
              ? new THREE.Color('#fff5d6')
              : new THREE.Color('#ff5564');
      treeLightsMeta.push({ basePos: p.clone(), heightNorm: hNorm, phase: i * 0.67, baseColor });
    }
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPts);
  const garlandRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(garlandCurve, 150, 0.08, 6, false),
    goldMat
  );
  treeGroup.add(garlandRibbon);

  // Instanced Tree Baubles (Gold + Ruby Red)
  const baubleGeo = new THREE.SphereGeometry(1, 12, 12);
  const redBaubleMat = new THREE.MeshStandardMaterial({
    color: '#c8202f',
    roughness: 0.18,
    metalness: 0.68,
  });
  const goldBaubleInst = new THREE.InstancedMesh(baubleGeo, goldMat, baubleMatricesGold.length);
  const redBaubleInst = new THREE.InstancedMesh(baubleGeo, redBaubleMat, baubleMatricesRed.length);
  baubleMatricesGold.forEach((m, i) => goldBaubleInst.setMatrixAt(i, m));
  baubleMatricesRed.forEach((m, i) => redBaubleInst.setMatrixAt(i, m));
  treeGroup.add(goldBaubleInst, redBaubleInst);

  // Instanced Spiral Fairy Light Bulbs (dynamic cascade color updated cleanly in update())
  const treeLightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const treeLightsMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    treeLightMat,
    treeLightsMeta.length
  );
  treeLightsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  treeLightsMeta.forEach((meta, i) => {
    dummy.position.copy(meta.basePos);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    treeLightsMesh.setMatrixAt(i, dummy.matrix);
    treeLightsMesh.setColorAt(i, meta.baseColor);
  });
  if (treeLightsMesh.instanceColor) treeLightsMesh.instanceColor.needsUpdate = true;
  treeGroup.add(treeLightsMesh);

  // Radiant Eight-Pointed Crown Star at (0, 13.2 in treeGroup => world y = 11.4)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 13.2, 0);
  treeGroup.add(starGroup);

  const starCoreMat = new THREE.MeshStandardMaterial({
    color: '#fff6d1',
    emissive: '#ffd26a',
    emissiveIntensity: 2.35,
    roughness: 0.14,
    metalness: 0.8,
  });
  const coreSphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), starCoreMat);
  starGroup.add(coreSphere);
  for (let arm = 0; arm < 8; arm++) {
    const isMajor = arm % 2 === 0;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(isMajor ? 0.24 : 0.16, isMajor ? 1.45 : 0.95, 6),
      starCoreMat
    );
    const pivot = new THREE.Group();
    pivot.rotation.z = (arm / 8) * Math.PI * 2;
    cone.position.y = isMajor ? 0.72 : 0.48;
    pivot.add(cone);
    starGroup.add(pivot);
  }
  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: '#ffd978',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starHalo.scale.set(4.5, 4.5, 1);
  starGroup.add(starHalo);

  // Soft GLSL Fresnel + vertical fade volumetric golden god-ray shader (no hard cone rims)
  const godRaysGroup = new THREE.Group();
  const godRayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#ffdf88') },
      uOpacity: { value: 0.08 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.05, 0.78, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float fresnel = pow(max(0.0, abs(dot(normalize(vNormalView), normalize(vViewDir)))), 2.4);
        float alpha = verticalFade * fresnel * uOpacity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const rayAngles = [
    [0, 0, 0.28],
    [0.16, 0.4, -0.34],
    [-0.18, -0.32, 0.68],
    [0.14, -0.18, -0.74],
  ];
  for (const [rx, ry, rz] of rayAngles) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 11.5, 16, 1, true), godRayMat);
    cone.position.y = -5.6;
    const holder = new THREE.Group();
    holder.rotation.set(rx, ry, rz);
    holder.add(cone);
    godRaysGroup.add(holder);
  }
  starGroup.add(godRaysGroup);

  // 8. SHARED ICICLES & GARLAND FAIRY LIGHTS AS EFFICIENT INSTANCED MESHES
  if (icicleLocalTransforms.length > 0) {
    const icicleMat = new THREE.MeshStandardMaterial({
      color: '#c9e6ff',
      emissive: '#31547a',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.15,
    });
    const icicleInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1, 1, 5),
      icicleMat,
      icicleLocalTransforms.length
    );
    // Re-position hall eave icicles in world relative to hallGroup
    hallGroup.updateMatrixWorld(true);
    icicleLocalTransforms.forEach((m, i) => {
      const worldMat = m.clone();
      // Approximate wing vs hall offset neatly by clamping near hall bounds
      worldMat.elements[13] += CITADEL_LAYOUT.hallCenter[1];
      worldMat.elements[14] += CITADEL_LAYOUT.hallCenter[2];
      icicleInst.setMatrixAt(i, worldMat);
    });
    group.add(icicleInst);
  }

  const ambientBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff6d8',
    emissive: '#ffbe58',
    emissiveIntensity: 1.95,
    roughness: 0.2,
  });
  const ambientBulbsMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 7, 7),
    ambientBulbMat,
    Math.max(1, bulbCollector.length)
  );
  bulbCollector.forEach((b, i) => {
    dummy.position.copy(b.pos);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    ambientBulbsMesh.setMatrixAt(i, dummy.matrix);
    ambientBulbsMesh.setColorAt(
      i,
      new THREE.Color(i % 3 === 0 ? '#ffd875' : i % 3 === 1 ? '#ff8e5c' : '#fff7dc')
    );
  });
  if (ambientBulbsMesh.instanceColor) ambientBulbsMesh.instanceColor.needsUpdate = true;
  group.add(ambientBulbsMesh);

  // Batch static architectural meshes by (material, shadow flags) for ~10x fewer WebGL draw calls (locked 60 FPS)
  group.updateMatrixWorld(true);
  const chimneyEmitters = chimneyEmitterSockets.map((socket) =>
    socket.getWorldPosition(new THREE.Vector3())
  );
  const dynamicRoots = new Set<THREE.Object3D>([starGroup, ...bellPivots]);
  const isInsideDynamicRoot = (node: THREE.Object3D | null): boolean => {
    let cur = node;
    while (cur) {
      if (dynamicRoots.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  interface BatchBucket {
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geoms: THREE.BufferGeometry[];
  }
  const buckets = new Map<string, BatchBucket>();
  const toRemove: THREE.Mesh[] = [];

  group.traverse((obj) => {
    if (
      (obj as THREE.InstancedMesh).isInstancedMesh ||
      !(obj as THREE.Mesh).isMesh ||
      isInsideDynamicRoot(obj)
    ) {
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material)) return;
    const mat = mesh.material;
    const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        geoms: [],
      };
      buckets.set(key, bucket);
    }
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    bucket.geoms.push(g);
    toRemove.push(mesh);
  });

  if (toRemove.length > 0) {
    toRemove.forEach((m) => {
      m.parent?.remove(m);
      m.geometry.dispose();
    });

    for (const bucket of buckets.values()) {
      if (bucket.geoms.length === 0) continue;
      const attrLists = bucket.geoms.map((g) => Object.keys(g.attributes));
      const commonAttrs = new Set(
        attrLists[0].filter((name) => attrLists.every((keys) => keys.includes(name)))
      );
      for (const g of bucket.geoms) {
        for (const attr of Object.keys(g.attributes)) {
          if (!commonAttrs.has(attr)) {
            g.deleteAttribute(attr);
          }
        }
      }
      const merged =
        bucket.geoms.length === 1 ? bucket.geoms[0] : mergeGeometries(bucket.geoms, false);
      if (merged) {
        const batched = new THREE.Mesh(merged, bucket.mat);
        batched.castShadow = bucket.castShadow;
        batched.receiveShadow = bucket.receiveShadow;
        group.add(batched);
      }
      if (bucket.geoms.length > 1) {
        bucket.geoms.forEach((g) => g.dispose());
      }
    }
  }

  const tmpCol = new THREE.Color();

  return {
    group,
    starGroup,
    starCoreMat,
    godRaysGroup,
    godRayMat,
    starHalo,
    treeLightsMesh,
    treeLightsMeta,
    ambientBulbsMesh,
    ambientBulbsCount: bulbCollector.length,
    windowMat,
    roseWindowMat,
    clockMat,
    chimneyEmberMat,
    chimneyEmitters,
    groundedPinesCount: pinePositions.length,
    bellPivots,
    update: (time, magicProgress, auroraFactor, dawnFactor) => {
      // Rotate Crown Star slowly & pulse glow + god-rays on Space
      starGroup.rotation.y = time * 0.48;
      const magicBellEnvelope = magicProgress > 0 ? Math.sin(magicProgress * Math.PI) : 0;
      const pulse = 1 + 0.14 * Math.sin(time * 2.6) + magicBellEnvelope * 1.45;
      starCoreMat.emissiveIntensity = 2.15 * pulse;
      starHalo.scale.setScalar(4.4 + 0.55 * Math.sin(time * 2.4) + magicBellEnvelope * 3.8);
      godRayMat.uniforms.uOpacity.value = 0.055 + magicBellEnvelope * 0.22;
      godRaysGroup.rotation.y = time * 0.22;

      // Tree fairy lights: gentle unsynchronized twinkle in idle, majestic upward cascade on Space!
      const cascadeFront = magicProgress * 1.45 - 0.15;
      for (let i = 0; i < treeLightsMeta.length; i++) {
        const meta = treeLightsMeta[i];
        const twinkle = 0.72 + 0.42 * Math.sin(time * 2.8 + meta.phase);
        const wave =
          magicProgress > 0
            ? Math.exp(-Math.pow((meta.heightNorm - cascadeFront) / 0.16, 2)) * 2.4 +
              (meta.heightNorm <= cascadeFront ? 0.55 : 0)
            : 0;
        const boost = twinkle + wave;
        tmpCol.copy(meta.baseColor).multiplyScalar(boost);
        treeLightsMesh.setColorAt(i, tmpCol);
      }
      if (treeLightsMesh.instanceColor) treeLightsMesh.instanceColor.needsUpdate = true;

      // Swinging church bells in towers (gentle sway in idle, festive ringing swing during magic!)
      const bellAmp = 0.07 + magicBellEnvelope * 0.46;
      const bellFreq = 1.6 + magicBellEnvelope * 4.5;
      bellPivots.forEach((pivot, idx) => {
        pivot.rotation.z = Math.sin(time * bellFreq + idx * 0.6) * bellAmp;
      });

      // Mood-calibrated window / rose window warmth (cozy contrast against dawn vs polar night)
      const windowGlowBase = 1.45 - dawnFactor * 0.62 + auroraFactor * 0.12 + magicBellEnvelope * 0.45;
      windowMat.emissiveIntensity = windowGlowBase;
      roseWindowMat.emissiveIntensity = windowGlowBase * 1.08;
      clockMat.emissiveIntensity = 1.08 - dawnFactor * 0.45 + magicBellEnvelope * 0.35;
      chimneyEmberMat.emissiveIntensity = 1.15 - dawnFactor * 0.35 + magicBellEnvelope * 0.75;
    },
  };
}
