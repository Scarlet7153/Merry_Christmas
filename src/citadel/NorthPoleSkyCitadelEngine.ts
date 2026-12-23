import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { buildCitadelArchitecture, type CitadelArchitectureHandle } from './architecture';
import { CitadelAudioEngine } from './audio';
import { buildCitadelEntities, type CitadelEntitiesHandle } from './entities';
import {
  CitadelFrostMistShader,
  createCitadelSkyMaterial,
  createCloudSeaMaterial,
} from './shaders';
import { createCitadelPbrTextures, type CitadelPbrTextures } from './textures';
import {
  CITADEL_LAYOUT,
  CITADEL_MOODS,
  CITADEL_VIEWS,
  type CitadelMoodId,
  type CitadelStateSnapshot,
  type CitadelViewId,
  type DioramaMetrics,
  type DioramaStatePatch,
} from './types';

export interface CitadelEngineOptions {
  embedded?: boolean;
  reducedMotion?: boolean;
  onStateChange?: (snapshot: CitadelStateSnapshot) => void;
  onContextLost?: () => void;
}

const MAGIC_DURATION_SEC = 6.2;

export class NorthPoleSkyCitadelEngine {
  private container: HTMLElement;
  private options: CitadelEngineOptions;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private frostPass: ShaderPass;

  private textures: CitadelPbrTextures;
  private skyMat: THREE.ShaderMaterial;
  private cloudMat0: THREE.ShaderMaterial;
  private cloudMat1: THREE.ShaderMaterial;
  private arch: CitadelArchitectureHandle;
  private entities: CitadelEntitiesHandle;
  private audio: CitadelAudioEngine;

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private citadelCoreLight: THREE.PointLight;
  private fog: THREE.FogExp2;

  private mood: CitadelMoodId = 0;
  private view: CitadelViewId = 1;
  private simTime = 0;
  private speed = 1;
  private magicActive = false;
  private magicElapsed = 0;
  private magicProgress = 0;
  private ringAlignment = 0;
  private paused = false;
  private disposed = false;
  private rafId: number | null = null;
  private lastWallMs = 0;

  // Camera transition state
  private transitioningCam = false;
  private camLerpT = 1;
  private camStartPos = new THREE.Vector3();
  private camEndPos = new THREE.Vector3();
  private targetStart = new THREE.Vector3();
  private targetEnd = new THREE.Vector3();
  private startFov = 45;
  private endFov = 45;
  private manualPoseLock = false;
  private lastSceneDrawCalls = 0;
  private lastSceneTriangles = 0;

  // Interpolated mood scalars & pre-allocated scratch buffers (zero per-frame GC allocations)
  private curZenith = new THREE.Color(CITADEL_MOODS[0].skyZenith);
  private curHorizon = new THREE.Color(CITADEL_MOODS[0].skyHorizon);
  private curFogColor = new THREE.Color(CITADEL_MOODS[0].fogColor);
  private curAurora = CITADEL_MOODS[0].auroraStrength;
  private curMoon = CITADEL_MOODS[0].moonVisibility;
  private curSun = CITADEL_MOODS[0].sunVisibility;
  private curGlyphBoost = CITADEL_MOODS[0].ringGlyphBoost;
  private curBloom = CITADEL_MOODS[0].bloomStrength;

  private tmpColor = new THREE.Color();
  private tmpColor2 = new THREE.Color();
  private tmpKeyPos = new THREE.Vector3();
  private tmpVec = new THREE.Vector3();
  private tmpStarWorld = new THREE.Vector3();
  private resizeObserver: ResizeObserver | null = null;
  private fps = 60;

  constructor(container: HTMLElement, options: CitadelEngineOptions = {}) {
    this.container = container;
    this.options = options;

    const width = Math.max(320, container.clientWidth || window.innerWidth || 1280);
    const height = Math.max(240, container.clientHeight || window.innerHeight || 720);

    this.scene = new THREE.Scene();
    const initialMood = CITADEL_MOODS[0];
    this.fog = new THREE.FogExp2(initialMood.fogColor, initialMood.fogDensity);
    this.scene.fog = this.fog;

    const initialView = CITADEL_VIEWS[1];
    const initialAspect = width / height;
    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(initialView.fov, initialAspect),
      initialAspect,
      0.25,
      340
    );
    this.camera.position.set(...initialView.position);

    // Chrome Metal safe renderer configuration: PCFShadowMap, ACESFilmicToneMapping & preserveDrawingBuffer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.target.set(...initialView.target);
    this.controls.minDistance = 9.5;
    this.controls.maxDistance = 104;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = 0.08;
    // Allow native vertical touch-scroll and wheel pagination over embedded section while preserving horizontal 3D orbit
    if (options.embedded) {
      this.controls.enableZoom = false;
      this.controls.enablePan = false;
      this.renderer.domElement.style.touchAction = 'pan-y';
    }
    this.controls.addEventListener('start', () => {
      this.transitioningCam = false;
      this.manualPoseLock = false;
    });

    // Procedural PBR Textures (zero network fetches)
    this.textures = createCitadelPbrTextures();

    // Lighting Rig (restraint: 2 directional lights, 1 hemisphere light, 1 central plaza warmth light)
    this.hemiLight = new THREE.HemisphereLight(
      initialMood.hemiSky,
      initialMood.hemiGround,
      initialMood.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(
      initialMood.keyLightColor,
      initialMood.keyLightIntensity
    );
    // Front-elevated key lighting illuminates facade masonry, slate roofs, tree & gate cleanly
    this.keyLight.position.set(-20, 32, 32);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -36;
    this.keyLight.shadow.camera.right = 36;
    this.keyLight.shadow.camera.top = 36;
    this.keyLight.shadow.camera.bottom = -36;
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 115;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(
      initialMood.fillLightColor,
      initialMood.fillLightIntensity
    );
    this.fillLight.position.set(24, 20, -32);
    this.scene.add(this.fillLight);

    this.citadelCoreLight = new THREE.PointLight('#ffcf7c', 3.8, 48, 1.3);
    this.citadelCoreLight.position.set(0, 6.2, 2.5);
    this.scene.add(this.citadelCoreLight);

    // Sky Dome
    this.skyMat = createCitadelSkyMaterial();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 40, 24), this.skyMat);
    this.scene.add(skyDome);

    // Boundless GLSL Billowing Cloud Ocean (under sky-bridges at y = -11.4 & -15.5)
    this.cloudMat0 = createCloudSeaMaterial(0);
    this.cloudMat1 = createCloudSeaMaterial(1);
    const cloudPlane0 = new THREE.Mesh(new THREE.PlaneGeometry(310, 310, 56, 56), this.cloudMat0);
    cloudPlane0.rotation.x = -Math.PI / 2;
    cloudPlane0.position.y = CITADEL_LAYOUT.cloudSeaY;
    const cloudPlane1 = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 36, 36), this.cloudMat1);
    cloudPlane1.rotation.x = -Math.PI / 2;
    cloudPlane1.position.y = CITADEL_LAYOUT.cloudSeaY - 4.2;
    this.scene.add(cloudPlane0, cloudPlane1);

    // Architecture, Great Tree, Clock-Bell Towers, Chimneys & Wreath Gate
    this.arch = buildCitadelArchitecture(this.textures);
    this.scene.add(this.arch.group);

    // Santa's Sleigh (9 Reindeer), 14 Snowy Owls, 165 Star Lanterns, Chimney Smoke & Snowfall
    this.entities = buildCitadelEntities(this.textures, this.arch.chimneyEmitters);
    this.scene.add(this.entities.group);

    // EffectComposer with threshold >= 0.90 (zero MSAA target + zero transmission => Chrome Metal safe)
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Capture exact 3D scene draw calls & triangles right after RenderPass before bloom quads reset info
    const recordSceneMetrics = (rendererInstance: THREE.WebGLRenderer) => {
      this.lastSceneDrawCalls = rendererInstance.info.render.calls;
      this.lastSceneTriangles = rendererInstance.info.render.triangles;
    };
    const metricsTapPass = new (class extends Pass {
      override render(rendererInstance: THREE.WebGLRenderer): void {
        recordSceneMetrics(rendererInstance);
      }
    })();
    metricsTapPass.needsSwap = false;
    this.composer.addPass(metricsTapPass);

    // Half-resolution Bloom pass runs ~4x faster on integrated GPUs with smoother soft halos
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(160, Math.floor(width * 0.5)), Math.max(120, Math.floor(height * 0.5))),
      initialMood.bloomStrength,
      0.46,
      0.9
    );
    this.composer.addPass(this.bloomPass);

    this.frostPass = new ShaderPass(CitadelFrostMistShader);
    if (options.embedded) {
      // Keep side edges airy & open when woven full-bleed into the main page
      this.frostPass.uniforms.uMistAmount.value = 0.055;
      this.frostPass.uniforms.uVignette.value = 0.07;
    }
    this.composer.addPass(this.frostPass);
    this.composer.addPass(new OutputPass());

    // Procedural WebAudio Engine
    this.audio = new CitadelAudioEngine();

    this.bindEvents();
    this.installQaHooks();
    this.applyImmediateMoodColors(0);
    this.stepSimulation(0.016);
    this.renderFrame();

    if (!options.reducedMotion) {
      this.startLoop();
    }
  }

  private bindEvents(): void {
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    if (!this.options.embedded) {
      this.renderer.domElement.addEventListener('pointerdown', this.handleFirstGesture, {
        once: true,
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this.handleResize);
    }
  }

  private handleFirstGesture = (): void => {
    this.audio.unlockAndPlay(true);
    this.emitState();
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.stopLoop();
    this.options.onContextLost?.();
  };

  private computeResponsiveFov(baseFov: number, aspect: number): number {
    if (aspect >= 0.95) return baseFov;
    return Math.min(72, baseFov + (0.95 - aspect) * 32);
  }

  handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth || window.innerWidth || 1280);
    const height = Math.max(240, this.container.clientHeight || window.innerHeight || 720);
    const aspect = width / height;
    this.camera.aspect = aspect;
    if (!this.manualPoseLock && !this.transitioningCam) {
      this.camera.fov = this.computeResponsiveFov(CITADEL_VIEWS[this.view].fov, aspect);
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(Math.max(160, Math.floor(width * 0.5)), Math.max(120, Math.floor(height * 0.5)));
  };

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused && !this.options.reducedMotion && this.rafId === null && !this.disposed) {
      this.lastWallMs = performance.now();
      this.startLoop();
    }
  }

  cycleMood(): CitadelMoodId {
    const next = ((this.mood + 1) % 3) as CitadelMoodId;
    this.setMood(next);
    return next;
  }

  setMood(moodId: CitadelMoodId): void {
    this.mood = moodId;
    this.emitState();
  }

  setView(viewId: CitadelViewId, instant = false): void {
    this.view = viewId;
    this.manualPoseLock = false;
    const preset = CITADEL_VIEWS[viewId];
    const targetFov = this.computeResponsiveFov(preset.fov, this.camera.aspect || 1);
    if (instant || this.options.reducedMotion) {
      this.camera.position.set(...preset.position);
      this.controls.target.set(...preset.target);
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.transitioningCam = false;
    } else {
      this.camStartPos.copy(this.camera.position);
      this.camEndPos.set(...preset.position);
      this.targetStart.copy(this.controls.target);
      this.targetEnd.set(...preset.target);
      this.startFov = this.camera.fov;
      this.endFov = targetFov;
      this.camLerpT = 0;
      this.transitioningCam = true;
    }
    this.emitState();
  }

  triggerMagic(): void {
    this.magicActive = true;
    this.magicElapsed = 0;
    this.magicProgress = 0.01;
    if (this.audio.isMuted() && !this.options.embedded) {
      this.audio.unlockAndPlay(true);
    }
    this.audio.playMagicCeremonyChime();
    this.emitState();
  }

  toggleMute(): boolean {
    const nextMuted = !this.audio.isMuted();
    if (!nextMuted) {
      this.audio.unlockAndPlay(true);
    } else {
      this.audio.setMuted(true);
    }
    this.emitState();
    return nextMuted;
  }

  setMuted(muted: boolean): void {
    if (!muted) {
      this.audio.unlockAndPlay(true);
    } else {
      this.audio.setMuted(true);
    }
    this.emitState();
  }

  getSnapshot(): CitadelStateSnapshot {
    return {
      mood: this.mood,
      view: this.view,
      magicActive: this.magicActive,
      magicProgress: Number(this.magicProgress.toFixed(3)),
      ringAlignment: Number(this.ringAlignment.toFixed(3)),
      muted: this.audio.isMuted(),
      time: Number(this.simTime.toFixed(3)),
      speed: this.speed,
    };
  }

  private emitState(): void {
    this.options.onStateChange?.(this.getSnapshot());
  }

  private applyImmediateMoodColors(moodId: CitadelMoodId): void {
    const m = CITADEL_MOODS[moodId];
    this.curZenith.set(m.skyZenith);
    this.curHorizon.set(m.skyHorizon);
    this.curFogColor.set(m.fogColor);
    this.curAurora = m.auroraStrength;
    this.curMoon = m.moonVisibility;
    this.curSun = m.sunVisibility;
    this.curGlyphBoost = m.ringGlyphBoost;
    this.curBloom = m.bloomStrength;
  }

  private stepSimulation(rawDt: number): void {
    const dt = Math.max(0, Math.min(0.1, rawDt)) * this.speed;
    this.simTime += dt;

    // 1. Space Magic Ceremonial Timeline
    if (this.magicActive) {
      this.magicElapsed += dt;
      if (this.magicElapsed >= MAGIC_DURATION_SEC) {
        this.magicActive = false;
        this.magicElapsed = 0;
        this.magicProgress = 0;
        this.ringAlignment = 0;
        this.emitState();
      } else {
        this.magicProgress = this.magicElapsed / MAGIC_DURATION_SEC;
        // Smooth ease-in alignment (0..0.3), hold (0.3..0.75), ease-out return (0.75..1.0)
        if (this.magicProgress < 0.28) {
          const u = this.magicProgress / 0.28;
          this.ringAlignment = u * u * (3 - 2 * u);
        } else if (this.magicProgress < 0.75) {
          this.ringAlignment = 1;
        } else {
          const u = (this.magicProgress - 0.75) / 0.25;
          this.ringAlignment = 1 - u * u * (3 - 2 * u);
        }
      }
    } else {
      this.ringAlignment = Math.max(0, this.ringAlignment - dt * 1.8);
    }

    // 2. Smooth Camera Preset Interpolation
    if (this.transitioningCam && !this.manualPoseLock) {
      this.camLerpT = Math.min(1, this.camLerpT + Math.max(dt, 0.016) * 0.92);
      const ease = 1 - Math.pow(1 - this.camLerpT, 3);
      this.camera.position.lerpVectors(this.camStartPos, this.camEndPos, ease);
      this.controls.target.lerpVectors(this.targetStart, this.targetEnd, ease);
      this.camera.fov = this.startFov + (this.endFov - this.startFov) * ease;
      this.camera.updateProjectionMatrix();
      if (this.camLerpT >= 1) {
        this.transitioningCam = false;
      }
    }
    this.controls.update();

    // 3. Smooth Atmosphere Cross-Fade (zero per-frame heap allocations)
    const targetMood = CITADEL_MOODS[this.mood];
    const blend = Math.min(1, Math.max(dt, 0.016) * 2.6);
    this.curZenith.lerp(this.tmpColor.set(targetMood.skyZenith), blend);
    this.curHorizon.lerp(this.tmpColor.set(targetMood.skyHorizon), blend);
    this.curFogColor.lerp(this.tmpColor.set(targetMood.fogColor), blend);
    this.curAurora += (targetMood.auroraStrength - this.curAurora) * blend;
    this.curMoon += (targetMood.moonVisibility - this.curMoon) * blend;
    this.curSun += (targetMood.sunVisibility - this.curSun) * blend;
    this.curGlyphBoost += (targetMood.ringGlyphBoost - this.curGlyphBoost) * blend;
    this.curBloom += (targetMood.bloomStrength - this.curBloom) * blend;

    this.fog.color.copy(this.curFogColor);
    this.fog.density += (targetMood.fogDensity - this.fog.density) * blend;
    this.keyLight.color.lerp(this.tmpColor.set(targetMood.keyLightColor), blend);
    this.keyLight.intensity += (targetMood.keyLightIntensity - this.keyLight.intensity) * blend;
    this.fillLight.color.lerp(this.tmpColor.set(targetMood.fillLightColor), blend);
    this.fillLight.intensity += (targetMood.fillLightIntensity - this.fillLight.intensity) * blend;
    this.hemiLight.color.lerp(this.tmpColor.set(targetMood.hemiSky), blend);
    this.hemiLight.groundColor.lerp(this.tmpColor.set(targetMood.hemiGround), blend);
    this.hemiLight.intensity += (targetMood.hemiIntensity - this.hemiLight.intensity) * blend;

    // Position key light direction cleanly on the Citadel's front slopes
    if (this.mood === 2) {
      this.tmpKeyPos.set(28, 22, 26);
    } else {
      this.tmpKeyPos.set(-20, 32, 32);
    }
    this.keyLight.position.lerp(this.tmpKeyPos, blend);

    // 4. Update Shaders, Architecture, Rings, Sleigh/Owls/Lanterns & WebAudio
    const magicBoost = this.magicProgress > 0 ? Math.sin(this.magicProgress * Math.PI) : 0;
    this.skyMat.uniforms.uTime.value = this.simTime;
    this.skyMat.uniforms.uZenith.value.copy(this.curZenith);
    this.skyMat.uniforms.uHorizon.value.copy(this.curHorizon);
    this.skyMat.uniforms.uAuroraStrength.value = this.curAurora;
    this.skyMat.uniforms.uMoonVis.value = this.curMoon;
    this.skyMat.uniforms.uSunVis.value = this.curSun;
    this.skyMat.uniforms.uMagicBoost.value = magicBoost;

    if (this.mood === 2) {
      this.tmpColor.set('#8f6985');
      this.tmpColor2.set('#ffded6');
    } else if (this.mood === 1) {
      this.tmpColor.set('#1a3b52');
      this.tmpColor2.set('#8ee2d4');
    } else {
      this.tmpColor.set('#2c4a78');
      this.tmpColor2.set('#bdd8f6');
    }

    for (const cm of [this.cloudMat0, this.cloudMat1]) {
      cm.uniforms.uTime.value = this.simTime;
      cm.uniforms.uFogColor.value.copy(this.curFogColor);
      cm.uniforms.uMagicBoost.value = magicBoost;
      cm.uniforms.uBaseColor.value.lerp(this.tmpColor, blend);
      cm.uniforms.uCrestColor.value.lerp(this.tmpColor2, blend);
    }

    const auroraFactor = this.curAurora;
    const dawnFactor = this.curSun;
    this.arch.update(this.simTime, this.magicProgress, auroraFactor, dawnFactor);

    const snowTint =
      this.mood === 2 ? '#ffe5db' : this.mood === 1 ? '#b2ede6' : '#bad1ee';
    const smokeTint =
      this.mood === 2 ? '#ffebe2' : this.mood === 1 ? '#c7f1eb' : '#d8e9ff';
    this.entities.update(dt, this.simTime, this.magicProgress, snowTint, smokeTint);

    this.bloomPass.strength = this.curBloom + magicBoost * 0.14;
    this.tmpColor.set(this.mood === 2 ? '#ffc4b5' : '#8fd3ff');
    this.frostPass.uniforms.uMistColor.value.copy(this.tmpColor);

    const sleighDist = this.entities.getSleighWorldPos(this.tmpVec).distanceTo(this.camera.position);
    this.audio.update(dt, sleighDist, this.simTime);
  }

  private renderFrame(): void {
    this.composer.render();
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastWallMs = performance.now();
    const tick = (nowMs: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.paused) {
        this.lastWallMs = nowMs;
        return;
      }
      const rawDelta = Math.max(0.001, (nowMs - this.lastWallMs) / 1000);
      this.fps = this.fps * 0.9 + Math.min(120, 1 / rawDelta) * 0.1;
      const dt = Math.min(0.05, rawDelta);
      this.lastWallMs = nowMs;
      this.stepSimulation(dt);
      this.renderFrame();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getMetrics(): DioramaMetrics {
    this.arch.starGroup.getWorldPosition(this.tmpStarWorld);
    this.tmpStarWorld.project(this.camera);
    const starVisible =
      this.tmpStarWorld.z >= -1 &&
      this.tmpStarWorld.z <= 1 &&
      Math.abs(this.tmpStarWorld.x) <= 1.05 &&
      Math.abs(this.tmpStarWorld.y) <= 1.05;

    const sleighDist = Number(
      this.entities.getSleighWorldPos(this.tmpVec).distanceTo(this.camera.position).toFixed(2)
    );
    const audioStats = this.audio.getStats();

    return {
      mood: this.mood,
      moodName: CITADEL_MOODS[this.mood].name,
      view: this.view,
      viewName: CITADEL_VIEWS[this.view].label,
      drawCalls: this.lastSceneDrawCalls || this.renderer.info.render.calls,
      triangles: this.lastSceneTriangles || this.renderer.info.render.triangles,
      magicActive: this.magicActive,
      ringAlignment: Number(this.ringAlignment.toFixed(3)),
      treeCascade: Number(this.magicProgress.toFixed(3)),
      minRingClearance: 0,
      sleighDistance: sleighDist,
      starVisible,
      chimneyCount: this.arch.chimneyEmitters.length,
      simTime: Number(this.simTime.toFixed(3)),
      audioRms: audioStats.rms,
      audioPeak: audioStats.peak,
      audioActive: audioStats.active,
      fps: Math.round(this.fps),
    };
  }

  private installQaHooks(): void {
    window.__setDioramaState = (patch: DioramaStatePatch) => {
      if (patch.mood !== undefined) {
        this.mood = patch.mood;
        this.applyImmediateMoodColors(patch.mood);
      }
      if (patch.view !== undefined) {
        this.setView(patch.view, true);
      }
      if (patch.speed !== undefined) {
        this.speed = Math.max(0, Math.min(4, patch.speed));
      }
      if (patch.muted !== undefined) {
        this.setMuted(patch.muted);
      }
      if (patch.magic) {
        this.magicActive = true;
        this.magicElapsed = MAGIC_DURATION_SEC * 0.45;
        this.magicProgress = 0.45;
        this.ringAlignment = 1;
      } else if (patch.magic === false) {
        this.magicActive = false;
        this.magicElapsed = 0;
        this.magicProgress = 0;
        this.ringAlignment = 0;
      }
      this.stepSimulation(0);
      this.renderFrame();
      this.emitState();
      return this.getSnapshot();
    };

    window.__advanceSimulation = (dt: number) => {
      const steps = Math.max(1, Math.ceil(Math.abs(dt) / 0.05));
      const subDt = dt / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(subDt);
      }
      this.renderFrame();
      return this.getMetrics();
    };

    window.__setCameraPose = ({ position, target, fov }) => {
      this.transitioningCam = false;
      this.manualPoseLock = true;
      this.camera.position.set(...position);
      this.controls.target.set(...target);
      if (fov !== undefined) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
      }
      this.controls.update();
      this.renderFrame();
    };

    window.__getDioramaMetrics = () => this.getMetrics();
  }

  dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('pointerdown', this.handleFirstGesture);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this.handleResize);
    }

    this.scene.traverse((obj) => {
      const renderable = obj as THREE.Mesh | THREE.Points | THREE.LineSegments | THREE.Sprite;
      if ('geometry' in renderable && renderable.geometry) {
        renderable.geometry.dispose();
      }
      if ('material' in renderable && renderable.material) {
        const mats = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];
        mats.forEach((mat) => mat?.dispose());
      }
    });
    this.textures.dispose();
    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.audio.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
