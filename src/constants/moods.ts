import { MoodConfig, MoodId } from '../types';

export const MOODS: Record<MoodId, MoodConfig> = {
  [MoodId.CHAKRA]: {
    id: MoodId.CHAKRA,
    nameHindi: 'चक्र',
    nameEnglish: 'Chakra',
    tagline: 'Moonlit indigo twilight & quiet silver ripples',
    skyStops: ['#0d0818', '#231433', '#49243d'],
    celestialType: 'moon',
    celestialColor: '#f6ebd8',
    celestialGlow: 'rgba(245, 235, 224, 0.35)',
    celestialYRatio: 0.23,
    starsOpacity: 0.9,
    cloudColor: 'rgba(130, 95, 138, 0.22)',
    hillFarColor: '#251328',
    hillNearColor: '#160917',
    lakeTopColor: '#2c1833',
    lakeBottomColor: '#12060e',
    petalColor: 'rgba(232, 153, 141, 0.72)',
    ambientGlow: 'rgba(148, 130, 212, 0.16)',
    accentHex: '#C7B8EA',
    lightLeakPrimary: 'rgba(176, 160, 238, 0.28)',
    lightLeakSecondary: 'rgba(224, 152, 168, 0.18)',
    lightLeakIntensity: 0.48,
  },
  [MoodId.SUNEHRI]: {
    id: MoodId.SUNEHRI,
    nameHindi: 'सुनहरी',
    nameEnglish: 'Sunehri',
    tagline: 'Molten amber dusk & brass-lit horizons',
    skyStops: ['#260d12', '#702b24', '#d48642'],
    celestialType: 'sun',
    celestialColor: '#ffcf7d',
    celestialGlow: 'rgba(255, 187, 92, 0.5)',
    celestialYRatio: 0.44,
    starsOpacity: 0.2,
    cloudColor: 'rgba(244, 177, 114, 0.28)',
    hillFarColor: '#451c1d',
    hillNearColor: '#240b0e',
    lakeTopColor: '#7a3b2a',
    lakeBottomColor: '#1b080b',
    petalColor: 'rgba(244, 191, 132, 0.78)',
    ambientGlow: 'rgba(244, 177, 114, 0.22)',
    accentHex: '#E9B44C',
    lightLeakPrimary: 'rgba(255, 189, 102, 0.38)',
    lightLeakSecondary: 'rgba(232, 118, 74, 0.26)',
    lightLeakIntensity: 0.92,
  },
  [MoodId.GULABI]: {
    id: MoodId.GULABI,
    nameHindi: 'गुलाबी',
    nameEnglish: 'Gulabi',
    tagline: 'Rose-petal evening & soft velvet blush',
    skyStops: ['#220914', '#5b1e33', '#c26872'],
    celestialType: 'sun',
    celestialColor: '#f7b2aa',
    celestialGlow: 'rgba(232, 153, 141, 0.48)',
    celestialYRatio: 0.39,
    starsOpacity: 0.42,
    cloudColor: 'rgba(232, 153, 141, 0.26)',
    hillFarColor: '#3c1522',
    hillNearColor: '#1e0910',
    lakeTopColor: '#692a3b',
    lakeBottomColor: '#17060b',
    petalColor: 'rgba(232, 153, 141, 0.85)',
    ambientGlow: 'rgba(232, 153, 141, 0.2)',
    accentHex: '#E8998D',
    lightLeakPrimary: 'rgba(242, 148, 140, 0.34)',
    lightLeakSecondary: 'rgba(248, 198, 134, 0.22)',
    lightLeakIntensity: 0.78,
  },
  [MoodId.SANDHYA]: {
    id: MoodId.SANDHYA,
    nameHindi: 'सांध्य',
    nameEnglish: 'Sandhya',
    tagline: 'Deep vermilion embers & lantern stillness',
    skyStops: ['#160609', '#4c161c', '#9e3e33'],
    celestialType: 'sun',
    celestialColor: '#f08a65',
    celestialGlow: 'rgba(224, 114, 78, 0.45)',
    celestialYRatio: 0.48,
    starsOpacity: 0.65,
    cloudColor: 'rgba(180, 92, 78, 0.25)',
    hillFarColor: '#310f14',
    hillNearColor: '#180609',
    lakeTopColor: '#521d20',
    lakeBottomColor: '#120507',
    petalColor: 'rgba(224, 128, 112, 0.78)',
    ambientGlow: 'rgba(212, 125, 82, 0.19)',
    accentHex: '#DE886B',
    lightLeakPrimary: 'rgba(232, 118, 82, 0.32)',
    lightLeakSecondary: 'rgba(244, 174, 98, 0.20)',
    lightLeakIntensity: 0.68,
  },
};

export const MOOD_ORDER: MoodId[] = [
  MoodId.GULABI,
  MoodId.SUNEHRI,
  MoodId.SANDHYA,
  MoodId.CHAKRA,
];

/**
 * Determines the natural sunset-to-night mood and suggested ambience balance for the current hour.
 */
export function getSunsetToNightMoodForDate(date: Date): {
  mood: MoodId;
  breezeWeight: number;
  cricketsWeight: number;
} {
  const minutes = date.getHours() * 60 + date.getMinutes();

  // 16:00 - 17:44: Golden late afternoon (Sunehri)
  if (minutes >= 16 * 60 && minutes < 17 * 60 + 45) {
    return { mood: MoodId.SUNEHRI, breezeWeight: 0.38, cricketsWeight: 0.12 };
  }
  // 17:45 - 19:14: Rose dusk (Gulabi)
  if (minutes >= 17 * 60 + 45 && minutes < 19 * 60 + 15) {
    return { mood: MoodId.GULABI, breezeWeight: 0.42, cricketsWeight: 0.25 };
  }
  // 19:15 - 20:44: Deep twilight (Sandhya)
  if (minutes >= 19 * 60 + 15 && minutes < 20 * 60 + 45) {
    return { mood: MoodId.SANDHYA, breezeWeight: 0.35, cricketsWeight: 0.42 };
  }
  // 20:45 - 04:59: Moonlit night (Chakra)
  if (minutes >= 20 * 60 + 45 || minutes < 5 * 60) {
    return { mood: MoodId.CHAKRA, breezeWeight: 0.3, cricketsWeight: 0.52 };
  }
  // 05:00 - 15:59: Morning / day calm (Gulabi soft prelude)
  return { mood: MoodId.GULABI, breezeWeight: 0.35, cricketsWeight: 0.15 };
}
