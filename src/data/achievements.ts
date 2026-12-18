import { AchievementDefinition, PlayerSaveData } from '../types/game';
import { OFFICIAL_LEVELS } from './levels';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-finish',
    title: 'Premier Drapeau à Damier',
    description: 'Terminer n’importe quel circuit officiel en mode Normal.',
    category: 'Course',
    rewardPoints: 80,
    tier: 'Bronze',
    target: 1,
    getProgress: (save) =>
      OFFICIAL_LEVELS.filter((l) => save.levelProgress[l.id]?.completed).length,
  },
  {
    id: 'three-levels',
    title: 'Pilote Polyvalent',
    description: 'Terminer 3 circuits officiels différents en mode Normal.',
    category: 'Course',
    rewardPoints: 180,
    tier: 'Argent',
    target: 3,
    getProgress: (save) =>
      OFFICIAL_LEVELS.filter((l) => save.levelProgress[l.id]?.completed).length,
  },
  {
    id: 'all-six-levels',
    title: 'Champion de la Route',
    description: 'Terminer les 6 circuits officiels en mode Normal.',
    category: 'Course',
    rewardPoints: 350,
    tier: 'Or',
    target: 6,
    getProgress: (save) =>
      OFFICIAL_LEVELS.filter((l) => save.levelProgress[l.id]?.completed).length,
  },
  {
    id: 'flawless-one',
    title: 'Trajectoire Parfaite',
    description: 'Terminer un circuit du premier coup sans aucun crash durant la session.',
    category: 'Maîtrise',
    rewardPoints: 120,
    tier: 'Bronze',
    target: 1,
    getProgress: (save) =>
      OFFICIAL_LEVELS.filter((l) => save.levelProgress[l.id]?.flawlessCompleted)
        .length,
  },
  {
    id: 'flawless-three',
    title: 'Sans Faute Absolu',
    description: 'Terminer 3 niveaux différents sans crash (du premier essai sur la session).',
    category: 'Maîtrise',
    rewardPoints: 320,
    tier: 'Or',
    target: 3,
    getProgress: (save) =>
      OFFICIAL_LEVELS.filter((l) => save.levelProgress[l.id]?.flawlessCompleted)
        .length,
  },
  {
    id: 'attempts-20',
    title: 'Persévérance Turbo',
    description: 'Cumuler 20 essais sur les circuits.',
    category: 'Maîtrise',
    rewardPoints: 70,
    tier: 'Bronze',
    target: 20,
    getProgress: (save) => save.totalAttempts,
  },
  {
    id: 'attempts-50',
    title: 'Vétéran de l’Asphalte',
    description: 'Atteindre 50 essais cumulés sur les pistes.',
    category: 'Maîtrise',
    rewardPoints: 160,
    tier: 'Argent',
    target: 50,
    getProgress: (save) => save.totalAttempts,
  },
  {
    id: 'garage-3-cars',
    title: 'Écurie en Expansion',
    description: 'Posséder au moins 3 voitures différentes dans le Garage.',
    category: 'Collection',
    rewardPoints: 140,
    tier: 'Argent',
    target: 3,
    getProgress: (save) => save.unlockedCars.length,
  },
  {
    id: 'custom-look',
    title: 'Style Paddock',
    description: 'Débloquer au moins 4 éléments visuels (peintures, motifs, jantes ou néons).',
    category: 'Collection',
    rewardPoints: 110,
    tier: 'Bronze',
    target: 4,
    getProgress: (save) =>
      Math.max(0, save.unlockedPaints.length - 1) +
      Math.max(0, save.unlockedUnderglows.length - 1) +
      Math.max(0, save.unlockedDecals.length - 1) +
      Math.max(0, save.unlockedWheels.length - 1),
  },
  {
    id: 'track-architect',
    title: 'Architecte de Circuit',
    description: 'Créer et sauvegarder une piste personnalisée dans l’éditeur.',
    category: 'Création',
    rewardPoints: 100,
    tier: 'Bronze',
    target: 1,
    getProgress: (save) => save.customLevels.length,
  },
];

export function evaluateNewAchievements(save: PlayerSaveData): {
  newlyUnlocked: AchievementDefinition[];
  bonusPoints: number;
} {
  const newlyUnlocked: AchievementDefinition[] = [];
  let bonusPoints = 0;

  for (const ach of ACHIEVEMENTS) {
    if (save.unlockedAchievements.includes(ach.id)) continue;
    if (ach.getProgress(save) >= ach.target) {
      newlyUnlocked.push(ach);
      bonusPoints += ach.rewardPoints;
    }
  }

  return { newlyUnlocked, bonusPoints };
}
