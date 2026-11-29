import {
  AmbienceState,
  AppSettings,
  MoodId,
  StorageSchemaV1,
  Track,
  TrackAvailability,
} from '../types';

export const STORAGE_KEY = 'shaam_e_mohabbat_v1';
export const STORAGE_VERSION = 1;

export const DEFAULT_AMBIENCE: AmbienceState = {
  masterVolume: 0.65,
  rain: { enabled: false, volume: 0.45 },
  crickets: { enabled: false, volume: 0.35 },
  breeze: { enabled: false, volume: 0.4 },
  vinyl: { enabled: false, volume: 0.25 },
};

export const DEFAULT_SETTINGS: AppSettings = {
  profileName: 'yashuK',
  defaultMood: MoodId.GULABI,
  defaultVolume: 75,
  shayariAutoAdvance: false,
  autoTimeOfDay: false,
  keepAwake: false,
  reducedMotionOverride: null,
  ambience: DEFAULT_AMBIENCE,
};

export function createDefaultStorageState(): StorageSchemaV1 {
  return {
    version: STORAGE_VERSION,
    activeMood: DEFAULT_SETTINGS.defaultMood,
    queue: [],
    originalQueueOrder: [],
    isShuffled: false,
    currentTrackId: null,
    favoriteIds: [],
    activePlaylistId: null,
    volume: DEFAULT_SETTINGS.defaultVolume,
    isMuted: false,
    settings: {
      ...DEFAULT_SETTINGS,
      ambience: {
        masterVolume: DEFAULT_AMBIENCE.masterVolume,
        rain: { ...DEFAULT_AMBIENCE.rain },
        crickets: { ...DEFAULT_AMBIENCE.crickets },
        breeze: { ...DEFAULT_AMBIENCE.breeze },
        vinyl: { ...DEFAULT_AMBIENCE.vinyl },
      },
    },
  };
}

function isMoodId(val: unknown): val is MoodId {
  return (
    val === MoodId.CHAKRA ||
    val === MoodId.SUNEHRI ||
    val === MoodId.GULABI ||
    val === MoodId.SANDHYA
  );
}

function clamp(num: unknown, min: number, max: number, fallback: number): number {
  if (typeof num !== 'number' || !Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeTrack(raw: unknown): Track | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.videoId !== 'string') return null;
  if (!/^[A-Za-z0-9_-]{11}$/.test(obj.videoId)) return null;

  const availability =
    obj.availability === TrackAvailability.RESTRICTED ||
    obj.availability === TrackAvailability.UNAVAILABLE
      ? obj.availability
      : TrackAvailability.AVAILABLE;

  return {
    id: obj.id,
    videoId: obj.videoId,
    sourceUrl:
      typeof obj.sourceUrl === 'string' && obj.sourceUrl.startsWith('http')
        ? obj.sourceUrl
        : `https://www.youtube.com/watch?v=${obj.videoId}`,
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title : `Track ${obj.videoId}`,
    artist: typeof obj.artist === 'string' && obj.artist.trim() ? obj.artist : 'YouTube',
    thumbnailUrl:
      typeof obj.thumbnailUrl === 'string' && obj.thumbnailUrl.startsWith('https://')
        ? obj.thumbnailUrl
        : `https://i.ytimg.com/vi/${obj.videoId}/hqdefault.jpg`,
    durationSeconds:
      typeof obj.durationSeconds === 'number' && Number.isFinite(obj.durationSeconds)
        ? obj.durationSeconds
        : undefined,
    availability,
    availabilityReason:
      typeof obj.availabilityReason === 'string' ? obj.availabilityReason : undefined,
    playlistId: typeof obj.playlistId === 'string' ? obj.playlistId : undefined,
    addedAt: typeof obj.addedAt === 'number' && Number.isFinite(obj.addedAt) ? obj.addedAt : Date.now(),
  };
}

function sanitizeAmbience(raw: unknown): AmbienceState {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AMBIENCE };
  const obj = raw as Record<string, unknown>;
  const layer = (val: unknown, fallback: { enabled: boolean; volume: number }) => {
    if (!val || typeof val !== 'object') return { ...fallback };
    const l = val as Record<string, unknown>;
    return {
      enabled: typeof l.enabled === 'boolean' ? l.enabled : fallback.enabled,
      volume: clamp(l.volume, 0, 1, fallback.volume),
    };
  };

  return {
    masterVolume: clamp(obj.masterVolume, 0, 1, DEFAULT_AMBIENCE.masterVolume),
    rain: layer(obj.rain, DEFAULT_AMBIENCE.rain),
    crickets: layer(obj.crickets, DEFAULT_AMBIENCE.crickets),
    breeze: layer(obj.breeze, DEFAULT_AMBIENCE.breeze),
    vinyl: layer(obj.vinyl, DEFAULT_AMBIENCE.vinyl),
  };
}

export interface LoadStorageResult {
  state: StorageSchemaV1;
  recoveredFromCorruption: boolean;
}

export function parseAndRecoverStorage(rawJson: string | null): LoadStorageResult {
  if (!rawJson) {
    return { state: createDefaultStorageState(), recoveredFromCorruption: false };
  }

  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { state: createDefaultStorageState(), recoveredFromCorruption: true };
    }

    const obj = parsed as Record<string, unknown>;
    const defaults = createDefaultStorageState();

    const rawSettings =
      obj.settings && typeof obj.settings === 'object'
        ? (obj.settings as Record<string, unknown>)
        : {};

    const settings: AppSettings = {
      profileName:
        typeof rawSettings.profileName === 'string' && rawSettings.profileName.trim()
          ? rawSettings.profileName.trim().slice(0, 40)
          : DEFAULT_SETTINGS.profileName,
      defaultMood: isMoodId(rawSettings.defaultMood)
        ? rawSettings.defaultMood
        : DEFAULT_SETTINGS.defaultMood,
      defaultVolume: clamp(rawSettings.defaultVolume, 0, 100, DEFAULT_SETTINGS.defaultVolume),
      shayariAutoAdvance:
        typeof rawSettings.shayariAutoAdvance === 'boolean'
          ? rawSettings.shayariAutoAdvance
          : false,
      autoTimeOfDay:
        typeof rawSettings.autoTimeOfDay === 'boolean'
          ? rawSettings.autoTimeOfDay
          : false,
      keepAwake:
        typeof rawSettings.keepAwake === 'boolean'
          ? rawSettings.keepAwake
          : false,
      reducedMotionOverride:
        typeof rawSettings.reducedMotionOverride === 'boolean'
          ? rawSettings.reducedMotionOverride
          : null,
      ambience: sanitizeAmbience(rawSettings.ambience),
    };

    const queue = Array.isArray(obj.queue)
      ? obj.queue.map(sanitizeTrack).filter((t): t is Track => t !== null)
      : [];

    const originalQueueOrder = Array.isArray(obj.originalQueueOrder)
      ? obj.originalQueueOrder.filter((id): id is string => typeof id === 'string')
      : queue.map((t) => t.id);

    const favoriteIds = Array.isArray(obj.favoriteIds)
      ? obj.favoriteIds.filter((id): id is string => typeof id === 'string')
      : [];

    const currentTrackId =
      typeof obj.currentTrackId === 'string' && queue.some((t) => t.id === obj.currentTrackId)
        ? obj.currentTrackId
        : queue[0]?.id ?? null;

    return {
      state: {
        version: STORAGE_VERSION,
        activeMood: isMoodId(obj.activeMood) ? obj.activeMood : settings.defaultMood,
        queue,
        originalQueueOrder,
        isShuffled: typeof obj.isShuffled === 'boolean' ? obj.isShuffled : false,
        currentTrackId,
        favoriteIds,
        activePlaylistId:
          typeof obj.activePlaylistId === 'string' ? obj.activePlaylistId : defaults.activePlaylistId,
        volume: clamp(obj.volume, 0, 100, settings.defaultVolume),
        isMuted: typeof obj.isMuted === 'boolean' ? obj.isMuted : false,
        settings,
      },
      recoveredFromCorruption: false,
    };
  } catch {
    return { state: createDefaultStorageState(), recoveredFromCorruption: true };
  }
}

export function loadStorageState(): LoadStorageResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { state: createDefaultStorageState(), recoveredFromCorruption: false };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const result = parseAndRecoverStorage(raw);
    if (result.recoveredFromCorruption) {
      saveStorageState(result.state);
    }
    return result;
  } catch {
    return { state: createDefaultStorageState(), recoveredFromCorruption: false };
  }
}

export function saveStorageState(state: StorageSchemaV1): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearStorageState(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function estimateStorageBytes(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? new Blob([raw]).size : 0;
  } catch {
    return 0;
  }
}
