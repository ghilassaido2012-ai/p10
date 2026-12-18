import { LevelDefinition, PlayerSaveData } from '../types/game';

const STORAGE_KEY = 'nitro_dash_save_v1';

export const DEFAULT_SAVE_DATA: PlayerSaveData = {
  points: 120,
  selectedCar: 'coupe',
  selectedPaint: 'amber-racing',
  selectedUnderglow: 'none',
  selectedDecal: 'none',
  selectedWheel: 'classic',
  unlockedCars: ['coupe'],
  unlockedPaints: ['amber-racing'],
  unlockedUnderglows: ['none'],
  unlockedDecals: ['none'],
  unlockedWheels: ['classic'],
  unlockedAchievements: [],
  flawlessLevelsCount: 0,
  totalAttempts: 0,
  levelProgress: {},
  customLevels: [],
  muted: false,
};

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE_DATA };
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    return {
      ...DEFAULT_SAVE_DATA,
      ...parsed,
      unlockedCars: parsed.unlockedCars?.length ? parsed.unlockedCars : ['coupe'],
      unlockedPaints: parsed.unlockedPaints?.length
        ? parsed.unlockedPaints
        : ['amber-racing'],
      unlockedUnderglows: parsed.unlockedUnderglows?.length
        ? parsed.unlockedUnderglows
        : ['none'],
      unlockedDecals: parsed.unlockedDecals?.length
        ? parsed.unlockedDecals
        : ['none'],
      unlockedWheels: parsed.unlockedWheels?.length
        ? parsed.unlockedWheels
        : ['classic'],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      levelProgress: parsed.levelProgress ?? {},
      customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : [],
    };
  } catch {
    return { ...DEFAULT_SAVE_DATA };
  }
}

export function writeSaveData(data: PlayerSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function saveCustomLevel(
  save: PlayerSaveData,
  level: LevelDefinition
): PlayerSaveData {
  const existingIdx = save.customLevels.findIndex((l) => l.id === level.id);
  const updated = [...save.customLevels];
  if (existingIdx >= 0) {
    updated[existingIdx] = level;
  } else {
    updated.unshift(level);
  }
  const next = { ...save, customLevels: updated };
  writeSaveData(next);
  return next;
}

export function deleteCustomLevel(
  save: PlayerSaveData,
  levelId: string
): PlayerSaveData {
  const next = {
    ...save,
    customLevels: save.customLevels.filter((l) => l.id !== levelId),
  };
  writeSaveData(next);
  return next;
}
