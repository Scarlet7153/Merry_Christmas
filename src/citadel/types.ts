export type CitadelMoodId = 0 | 1 | 2;
export type CitadelViewId = 1 | 2 | 3 | 4;

export interface CitadelMoodConfig {
  id: CitadelMoodId;
  key: 'night' | 'aurora' | 'dawn';
  name: string;
  subtitle: string;
  skyZenith: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  keyLightColor: string;
  keyLightIntensity: number;
  fillLightColor: string;
  fillLightIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  auroraStrength: number;
  moonVisibility: number;
  sunVisibility: number;
  ringGlyphBoost: number;
  bloomStrength: number;
}

export interface CitadelViewPreset {
  id: CitadelViewId;
  key: string;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface CitadelStateSnapshot {
  mood: CitadelMoodId;
  view: CitadelViewId;
  magicActive: boolean;
  magicProgress: number;
  ringAlignment: number;
  muted: boolean;
  time: number;
  speed: number;
}

export interface DioramaStatePatch {
  mood?: CitadelMoodId;
  view?: CitadelViewId;
  magic?: boolean;
  speed?: number;
  muted?: boolean;
}

export interface DioramaMetrics {
  mood: CitadelMoodId;
  moodName: string;
  view: CitadelViewId;
  viewName: string;
  drawCalls: number;
  triangles: number;
  magicActive: boolean;
  ringAlignment: number;
  treeCascade: number;
  minRingClearance: number;
  sleighDistance: number;
  starVisible: boolean;
  chimneyCount: number;
  simTime: number;
  audioRms: number;
  audioPeak: number;
  audioActive: boolean;
  fps: number;
}

export const CITADEL_PALETTE = {
  navy: '#0a1024',
  navyPanel: 'rgba(10, 16, 36, 0.76)',
  snowWhite: '#f4f8ff',
  gold: '#e8b64a',
  goldSoft: '#f9dc8e',
  hollyRed: '#c8202f',
  deepPine: '#1f5d3a',
  frostBlue: '#8fd3ff',
} as const;

export const CITADEL_MOODS: Record<CitadelMoodId, CitadelMoodConfig> = {
  0: {
    id: 0,
    key: 'night',
    name: 'Đêm Vọng Giáng Sinh',
    subtitle: 'Trăng bạc vằng vặc, đèn hổ phách rực rỡ giữa biển mây tuyết đêm',
    skyZenith: '#0a1938',
    skyHorizon: '#23477d',
    fogColor: '#183466',
    fogDensity: 0.0036,
    keyLightColor: '#e4f0ff',
    keyLightIntensity: 2.25,
    fillLightColor: '#6d98d6',
    fillLightIntensity: 1.25,
    hemiSky: '#588cd1',
    hemiGround: '#324a78',
    hemiIntensity: 1.18,
    auroraStrength: 0.16,
    moonVisibility: 1.0,
    sunVisibility: 0.0,
    ringGlyphBoost: 1.18,
    bloomStrength: 0.36,
  },
  1: {
    id: 1,
    key: 'aurora',
    name: 'Cực quang Bắc Cực',
    subtitle: 'Dải cực quang ngọc lam - tím uốn lượn phản chiếu mái tuyết và làn khói ấm trên lâu đài',
    skyZenith: '#081730',
    skyHorizon: '#16415c',
    fogColor: '#133750',
    fogDensity: 0.0035,
    keyLightColor: '#bff7ec',
    keyLightIntensity: 2.15,
    fillLightColor: '#9880dc',
    fillLightIntensity: 1.2,
    hemiSky: '#63d1bf',
    hemiGround: '#2f4570',
    hemiIntensity: 1.22,
    auroraStrength: 1.0,
    moonVisibility: 0.58,
    sunVisibility: 0.0,
    ringGlyphBoost: 1.95,
    bloomStrength: 0.4,
  },
  2: {
    id: 2,
    key: 'dawn',
    name: 'Bình minh tuyết trắng',
    subtitle: 'Ánh hồng vàng ban mai bảng lảng sương ngọc trai như tấm thiệp Giáng Sinh cổ',
    skyZenith: '#385185',
    skyHorizon: '#f2b8ae',
    fogColor: '#cf9ca8',
    fogDensity: 0.0038,
    keyLightColor: '#ffe0c7',
    keyLightIntensity: 2.4,
    fillLightColor: '#a3c4f0',
    fillLightIntensity: 1.3,
    hemiSky: '#ffd6d0',
    hemiGround: '#60729b',
    hemiIntensity: 1.35,
    auroraStrength: 0.0,
    moonVisibility: 0.0,
    sunVisibility: 1.0,
    ringGlyphBoost: 0.92,
    bloomStrength: 0.28,
  },
};

export const CITADEL_VIEWS: Record<CitadelViewId, CitadelViewPreset> = {
  1: {
    id: 1,
    key: 'hero',
    label: 'Toàn cảnh thành Giáng Sinh',
    shortLabel: 'Toàn cảnh',
    position: [26, 20.5, 50],
    target: [0, 5.2, 1.5],
    fov: 45,
  },
  2: {
    id: 2,
    key: 'gate',
    label: 'Ngước nhìn từ cổng nguyệt quế',
    shortLabel: 'Cổng nguyệt quế',
    position: [0.6, -1.6, 29.8],
    target: [0, 7.6, 1.2],
    fov: 48,
  },
  3: {
    id: 3,
    key: 'eaves',
    label: 'Mái tuyết và ống khói cận cảnh',
    shortLabel: 'Mái tuyết & Ống khói',
    position: [-15.4, 12.2, 11.4],
    target: [0.2, 8.6, -5.2],
    fov: 45,
  },
  4: {
    id: 4,
    key: 'zenith',
    label: 'Đỉnh trời nhìn xuống',
    shortLabel: 'Đỉnh trời',
    position: [4.5, 62.0, 26.0],
    target: [0, 3.0, 0.0],
    fov: 46,
  },
};

/**
 * Deterministic spatial layout bounds guaranteeing clean separation between
 * peaks, towers, bridges, the Great Christmas Tree, Wreath Gate, and cozy chimneys.
 */
export const CITADEL_LAYOUT = {
  hallCenter: [0, 0, -7.8] as const,
  hallPeakY: 16.4,
  treePos: [0, -1.8, 5.2] as const,
  treeStarY: 11.4,
  bellTowerCoords: [
    [-18.6, -1.5, 1.5],
    [18.6, -1.5, 1.5],
  ] as const,
  bellTowerPeakY: 18.4,
  wreathGatePos: [0, -4.4, 20.0] as const,
  wreathGatePeakY: 4.8,
  rearSummitPos: [0, 0, -18.0] as const,
  rearSummitPeakY: 20.0,
  satelliteSpires: [
    [-19.5, -3.2, -12.2, 8.8],
    [19.5, -3.2, -12.2, 8.6],
    [-14.8, -4.2, 16.0, 6.4],
    [14.8, -4.2, 16.0, 6.4],
    [-9.5, -2.5, -19.2, 9.2],
    [9.5, -2.5, -19.2, 9.2],
  ] as const,
  cloudSeaY: -11.4,
};

declare global {
  interface Window {
    __setDioramaState?: (patch: DioramaStatePatch) => CitadelStateSnapshot;
    __advanceSimulation?: (dt: number) => DioramaMetrics;
    __setCameraPose?: (pose: {
      position: [number, number, number];
      target: [number, number, number];
      fov?: number;
    }) => void;
    __getDioramaMetrics?: () => DioramaMetrics;
  }
}
