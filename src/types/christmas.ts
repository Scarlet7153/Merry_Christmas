export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isChristmasDay: boolean;
  targetYear: number;
}

export type WishCardTheme = 'red-velvet' | 'emerald' | 'champagne-gold' | 'snow-pine';

export interface WishCardData {
  id: string;
  theme: WishCardTheme;
  symbol: string;
  label: string;
  coverTitle: string;
  coverSubtitle: string;
  wishHeading: string;
  wishVi: string;
  wishEn: string;
  wishGift: string;
  signature: string;
}

export interface MysteryGiftData {
  id: string;
  title: string;
  boxColor: string;
  ribbonColor: string;
  accentHex: string;
  scale: [number, number, number];
  position: [number, number, number];
  rotationY: number;
  badge: string;
  heading: string;
  messageVi: string;
  messageEn: string;
}

export interface MusicTrackData {
  id: string;
  title: string;
  composer: string;
  tempoBpm: number;
  audioUrl?: string;
}

export type SnowGlobeSceneType = 'village' | 'castle' | 'cathedral';

export interface SnowGlobeData {
  id: string;
  sceneType: SnowGlobeSceneType;
  editionLabel: string;
  titleEn: string;
  titleVi: string;
  descriptionVi: string;
  quoteEn: string;
  position: [number, number, number];
  azimuthAngle: number;
}
