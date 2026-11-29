export enum MoodId {
  CHAKRA = 'chakra',
  SUNEHRI = 'sunehri',
  GULABI = 'gulabi',
  SANDHYA = 'sandhya',
}

export enum TrackAvailability {
  AVAILABLE = 'available',
  RESTRICTED = 'restricted',
  UNAVAILABLE = 'unavailable',
}

export enum PlayerStatus {
  IDLE = 'idle',
  LOADING_API = 'loading_api',
  READY = 'ready',
  PLAYING = 'playing',
  PAUSED = 'paused',
  BUFFERING = 'buffering',
  ENDED = 'ended',
  ERROR = 'error',
}

export interface MoodConfig {
  id: MoodId;
  nameHindi: string;
  nameEnglish: string;
  tagline: string;
  skyStops: [string, string, string];
  celestialType: 'moon' | 'sun';
  celestialColor: string;
  celestialGlow: string;
  celestialYRatio: number;
  starsOpacity: number;
  cloudColor: string;
  hillFarColor: string;
  hillNearColor: string;
  lakeTopColor: string;
  lakeBottomColor: string;
  petalColor: string;
  ambientGlow: string;
  accentHex: string;
  lightLeakPrimary: string;
  lightLeakSecondary: string;
  lightLeakIntensity: number;
}

export interface Track {
  id: string;
  videoId: string;
  sourceUrl: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  availability: TrackAvailability;
  availabilityReason?: string;
  playlistId?: string;
  lyrics?: string;
  addedAt: number;
}

export interface ShayariCouplet {
  id: string;
  mood: MoodId;
  line1: string;
  line2: string;
}

export interface AmbienceLayerState {
  enabled: boolean;
  volume: number; // 0 to 1
}

export interface AmbienceState {
  masterVolume: number; // 0 to 1
  rain: AmbienceLayerState;
  crickets: AmbienceLayerState;
  breeze: AmbienceLayerState;
  vinyl: AmbienceLayerState;
}

export type SleepTimerMode = 'off' | '15' | '30' | '45' | '60' | 'end_of_track';

export interface AppSettings {
  profileName: string;
  defaultMood: MoodId;
  defaultVolume: number; // 0 to 100
  shayariAutoAdvance: boolean;
  autoTimeOfDay: boolean;
  keepAwake: boolean;
  reducedMotionOverride: boolean | null;
  ambience: AmbienceState;
}

export interface CuratorStatus {
  curator: string;
  hasCuratedPlaylist: boolean;
}

export interface CuratedPlaylistResponse {
  curator: string;
  hasCuratedPlaylist: boolean;
  activePlaylistId: string | null;
  tracks: Track[];
  warning?: string;
}

export interface StorageSchemaV1 {
  version: 1;
  activeMood: MoodId;
  queue: Track[];
  originalQueueOrder: string[];
  isShuffled: boolean;
  currentTrackId: string | null;
  favoriteIds: string[];
  activePlaylistId: string | null;
  volume: number;
  isMuted: boolean;
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}
