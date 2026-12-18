import { LevelDefinition, LevelTheme, Obstacle, ObstacleType } from '../types/game';

export const LEVEL_THEMES: LevelTheme[] = [
  {
    id: 'urban-night',
    name: 'Autoroute Nocturne',
    skyTop: '#0B1120',
    skyBottom: '#1E293B',
    gridColor: 'rgba(148, 163, 184, 0.08)',
    groundColor: '#0F172A',
    groundLine: '#F59E0B',
    accent: '#F59E0B',
  },
  {
    id: 'solar-canyon',
    name: 'Canyon Solaire',
    skyTop: '#1A1016',
    skyBottom: '#3B1D1A',
    gridColor: 'rgba(251, 146, 60, 0.09)',
    groundColor: '#1C1315',
    groundLine: '#FB923C',
    accent: '#FB923C',
  },
  {
    id: 'electric-circuit',
    name: 'Circuit Électrique',
    skyTop: '#091521',
    skyBottom: '#0F293A',
    gridColor: 'rgba(34, 211, 238, 0.08)',
    groundColor: '#0B1926',
    groundLine: '#22D3EE',
    accent: '#22D3EE',
  },
  {
    id: 'emerald-tarmac',
    name: 'Asphalte Émeraude',
    skyTop: '#091915',
    skyBottom: '#122E26',
    gridColor: 'rgba(16, 185, 129, 0.08)',
    groundColor: '#0A1E19',
    groundLine: '#10B981',
    accent: '#10B981',
  },
  {
    id: 'coastal-viaduct',
    name: 'Viaduc Côtier',
    skyTop: '#0D172A',
    skyBottom: '#1D3557',
    gridColor: 'rgba(96, 165, 250, 0.09)',
    groundColor: '#0F1C30',
    groundLine: '#60A5FA',
    accent: '#60A5FA',
  },
  {
    id: 'golden-horizon',
    name: 'Crépuscule Doré',
    skyTop: '#191324',
    skyBottom: '#382236',
    gridColor: 'rgba(251, 191, 36, 0.08)',
    groundColor: '#181122',
    groundLine: '#FBBF24',
    accent: '#FBBF24',
  },
];

let uidCounter = 1;
function obs(type: ObstacleType, gx: number, gy: number, w = 1, h = 1): Obstacle {
  return {
    id: `o_${uidCounter++}`,
    type,
    gx,
    gy,
    w,
    h,
  };
}

function blockRow(gxStart: number, gxEnd: number, gy: number): Obstacle[] {
  const list: Obstacle[] = [];
  for (let gx = gxStart; gx <= gxEnd; gx++) {
    list.push(obs('BLOCK', gx, gy));
  }
  return list;
}

function buildLevel1(): LevelDefinition {
  const obstacles: Obstacle[] = [
    // Very approachable intro
    obs('SPIKE', 18, 0),
    obs('SPIKE', 30, 0),
    obs('SPIKE', 42, 0),

    // Gentle elevated road bridges
    ...blockRow(52, 58, 0),
    obs('SPIKE', 56, 1),
    ...blockRow(62, 68, 1),

    // Drop down & single spike
    obs('SPIKE', 78, 0),

    // Fun yellow ramp pad onto bridge
    obs('PAD_JUMP', 88, 0),
    obs('SPIKE', 90, 0),
    obs('SPIKE', 91, 0),
    ...blockRow(94, 101, 2),
    obs('SPIKE', 98, 3),

    // Easy nitro ring
    obs('RING_JUMP', 105, 3),
    ...blockRow(109, 115, 2),

    // Ground rhythm
    obs('SPIKE', 124, 0),
    obs('SPIKE', 135, 0),

    // Wide open glider flyover
    obs('PORTAL_GLIDER', 144, 2),
    obs('SAW', 156, 4),
    ...blockRow(163, 168, 1),
    obs('SAW', 175, 5),
    obs('PORTAL_CAR', 184, 2),

    // Relaxed final sprint
    obs('SPIKE', 194, 0),
    obs('PAD_JUMP', 202, 0),
    obs('SPIKE', 204, 0),
    ...blockRow(208, 214, 2),
  ];

  return {
    id: 'level-1',
    name: 'Autoroute Urbaine',
    difficulty: 'Très Facile',
    bpm: 118,
    baseSpeed: 0.94,
    lengthGrid: 224,
    theme: LEVEL_THEMES[0],
    obstacles,
    rewardBonus: 140,
  };
}

function buildLevel2(): LevelDefinition {
  const obstacles: Obstacle[] = [
    obs('SPIKE', 16, 0),
    obs('SPIKE', 26, 0),
    obs('SPIKE', 27, 0),

    ...blockRow(36, 41, 0),
    ...blockRow(45, 50, 1),
    obs('SPIKE', 48, 2),
    ...blockRow(54, 59, 0),

    // Pad + elevated road
    obs('PAD_JUMP', 66, 0),
    obs('SPIKE', 68, 0),
    obs('SPIKE', 69, 0),
    ...blockRow(72, 78, 2),
    obs('RING_JUMP', 82, 3),
    ...blockRow(86, 92, 2),
    obs('SPIKE', 90, 3),

    // Ground spikes
    obs('SPIKE', 102, 0),
    obs('SPIKE', 112, 0),
    obs('SPIKE', 113, 0),

    // Glider section with wide spacing
    obs('PORTAL_GLIDER', 122, 2),
    ...blockRow(130, 134, 0),
    ...blockRow(130, 134, 7),
    obs('SAW', 141, 4),
    ...blockRow(148, 152, 2),
    obs('SAW', 160, 5),
    obs('PORTAL_CAR', 168, 2),

    // Finish climb
    obs('SPIKE', 178, 0),
    obs('PAD_JUMP', 186, 0),
    obs('SPIKE', 188, 0),
    obs('SPIKE', 189, 0),
    ...blockRow(192, 198, 2),
    obs('SPIKE', 206, 0),
    obs('SPIKE', 207, 0),
  ];

  return {
    id: 'level-2',
    name: 'Boulevard Solaire',
    difficulty: 'Facile',
    bpm: 122,
    baseSpeed: 0.98,
    lengthGrid: 218,
    theme: LEVEL_THEMES[3],
    obstacles,
    rewardBonus: 170,
  };
}

function buildLevel3(): LevelDefinition {
  const obstacles: Obstacle[] = [
    obs('SPIKE', 15, 0),
    obs('SPIKE', 16, 0),
    ...blockRow(24, 28, 0),
    ...blockRow(31, 36, 1),
    obs('SPIKE', 34, 2),

    // Nitro ring jump over spikes
    obs('SPIKE', 42, 0),
    obs('SPIKE', 43, 0),
    obs('RING_JUMP', 46, 2),
    obs('SPIKE', 48, 0),
    ...blockRow(52, 57, 2),

    // 2x Speed burst on clean track
    obs('PORTAL_SPEED_2X', 63, 1),
    obs('SPIKE', 73, 0),
    obs('PAD_JUMP', 82, 0),
    obs('SPIKE', 84, 0),
    obs('SPIKE', 85, 0),
    ...blockRow(88, 94, 2),
    obs('RING_JUMP', 98, 4),
    ...blockRow(102, 108, 3),

    obs('PORTAL_SPEED_1X', 115, 2),
    obs('PORTAL_GLIDER', 122, 2),
    ...blockRow(130, 134, 0),
    ...blockRow(130, 134, 7),
    obs('SAW', 140, 3),
    ...blockRow(146, 151, 2),
    obs('SAW', 158, 5),
    obs('PORTAL_CAR', 166, 2),

    // Canyon finale
    obs('SPIKE', 176, 0),
    ...blockRow(183, 188, 1),
    obs('RING_JUMP', 191, 3),
    ...blockRow(195, 200, 2),
    obs('PAD_JUMP', 207, 0),
    obs('SPIKE', 209, 0),
    obs('SPIKE', 210, 0),
    ...blockRow(213, 218, 2),
  ];

  return {
    id: 'level-3',
    name: 'Canyon Solaire',
    difficulty: 'Normal',
    bpm: 128,
    baseSpeed: 1.03,
    lengthGrid: 228,
    theme: LEVEL_THEMES[1],
    obstacles,
    rewardBonus: 210,
  };
}

function buildLevel4(): LevelDefinition {
  const obstacles: Obstacle[] = [
    ...blockRow(14, 19, 0),
    obs('SPIKE', 17, 1),
    obs('RING_JUMP', 22, 2),
    ...blockRow(25, 31, 2),
    obs('SPIKE', 29, 3),

    // Coastal speed ramp
    obs('PAD_JUMP', 38, 0),
    obs('SPIKE', 40, 0),
    obs('SPIKE', 41, 0),
    ...blockRow(44, 51, 2),
    obs('PORTAL_SPEED_2X', 54, 3),
    obs('SPIKE', 64, 0),
    obs('SPIKE', 65, 0),
    obs('PAD_JUMP', 74, 0),
    obs('SPIKE', 76, 0),
    obs('SPIKE', 77, 0),
    ...blockRow(80, 86, 2),
    obs('PORTAL_SPEED_1X', 91, 2),

    // Glider over viaduct
    obs('PORTAL_GLIDER', 97, 2),
    obs('SAW', 107, 3),
    ...blockRow(113, 118, 1),
    ...blockRow(113, 118, 7),
    obs('SAW', 124, 5),
    obs('SAW', 132, 3),
    ...blockRow(138, 143, 0),
    ...blockRow(138, 143, 6),
    obs('PORTAL_CAR', 150, 2),

    // Double bridge jump
    obs('SPIKE', 160, 0),
    obs('SPIKE', 161, 0),
    ...blockRow(168, 173, 1),
    obs('RING_JUMP', 176, 3),
    ...blockRow(180, 186, 2),
    obs('SPIKE', 184, 3),
    obs('SPIKE', 195, 0),
    obs('SPIKE', 196, 0),
    obs('PAD_JUMP', 204, 0),
    obs('SPIKE', 206, 0),
    obs('SPIKE', 207, 0),
    ...blockRow(210, 216, 2),
  ];

  return {
    id: 'level-4',
    name: 'Viaduc Côtier',
    difficulty: 'Normal',
    bpm: 132,
    baseSpeed: 1.06,
    lengthGrid: 226,
    theme: LEVEL_THEMES[4],
    obstacles,
    rewardBonus: 240,
  };
}

function buildLevel5(): LevelDefinition {
  const obstacles: Obstacle[] = [
    obs('SPIKE', 15, 0),
    obs('SPIKE', 16, 0),
    obs('RING_JUMP', 20, 2),
    obs('SPIKE', 22, 0),

    // Accessible gravity flip onto ceiling highway
    obs('PAD_GRAVITY', 29, 0),
    ...blockRow(34, 45, 8),
    obs('SPIKE_DOWN', 39, 7),
    obs('PORTAL_GRAVITY_NORMAL', 49, 6),

    // Landing on elevated blocks
    ...blockRow(54, 61, 1),
    obs('SPIKE', 58, 2),
    obs('RING_JUMP', 64, 3),
    ...blockRow(68, 74, 2),

    // 2x Speed + Glider
    obs('PORTAL_SPEED_2X', 80, 2),
    obs('PORTAL_GLIDER', 85, 2),
    obs('SAW', 95, 3),
    ...blockRow(101, 106, 0),
    ...blockRow(101, 106, 6),
    obs('SAW', 113, 5),
    obs('SAW', 121, 3),
    obs('PORTAL_CAR', 129, 2),
    obs('PORTAL_SPEED_1X', 134, 1),

    // Second gravity bridge
    obs('SPIKE', 143, 0),
    obs('SPIKE', 144, 0),
    obs('PAD_JUMP', 151, 0),
    obs('SPIKE', 153, 0),
    obs('SPIKE', 154, 0),
    ...blockRow(157, 164, 2),
    obs('PORTAL_GRAVITY_FLIP', 168, 3),
    ...blockRow(173, 183, 8),
    obs('SPIKE_DOWN', 178, 7),
    obs('PORTAL_GRAVITY_NORMAL', 187, 6),

    // Final sprint
    ...blockRow(192, 198, 1),
    obs('SPIKE', 196, 2),
    obs('PAD_JUMP', 205, 0),
    obs('SPIKE', 207, 0),
    obs('SPIKE', 208, 0),
    ...blockRow(211, 218, 2),
  ];

  return {
    id: 'level-5',
    name: 'Nuit Électrique',
    difficulty: 'Intermédiaire',
    bpm: 138,
    baseSpeed: 1.1,
    lengthGrid: 228,
    theme: LEVEL_THEMES[2],
    obstacles,
    rewardBonus: 280,
  };
}

function buildLevel6(): LevelDefinition {
  const obstacles: Obstacle[] = [
    obs('SPIKE', 14, 0),
    obs('SPIKE', 15, 0),
    obs('PAD_JUMP', 22, 0),
    obs('SPIKE', 24, 0),
    obs('SPIKE', 25, 0),
    ...blockRow(28, 34, 2),
    obs('RING_JUMP', 37, 4),
    ...blockRow(41, 47, 3),
    obs('SPIKE', 45, 4),

    // Gravity inversion highway
    obs('PORTAL_GRAVITY_FLIP', 52, 4),
    ...blockRow(57, 69, 8),
    obs('SPIKE_DOWN', 62, 7),
    obs('SPIKE_DOWN', 67, 7),
    obs('PORTAL_GRAVITY_NORMAL', 73, 6),

    // Speed 2x run
    ...blockRow(78, 84, 1),
    obs('PORTAL_SPEED_2X', 87, 2),
    obs('SPIKE', 97, 0),
    obs('SPIKE', 98, 0),
    obs('RING_JUMP', 102, 2),
    obs('SPIKE', 104, 0),
    obs('SPIKE', 105, 0),
    ...blockRow(109, 115, 2),

    // Glider finale
    obs('PORTAL_GLIDER', 121, 3),
    obs('SAW', 130, 4),
    ...blockRow(136, 141, 0),
    ...blockRow(136, 141, 7),
    obs('SAW', 148, 5),
    obs('SAW', 156, 3),
    ...blockRow(162, 167, 1),
    ...blockRow(162, 167, 7),
    obs('PORTAL_CAR', 174, 2),
    obs('PORTAL_SPEED_1X', 179, 1),

    // Victory stretch
    obs('SPIKE', 188, 0),
    obs('SPIKE', 189, 0),
    obs('PAD_JUMP', 196, 0),
    obs('SPIKE', 198, 0),
    obs('SPIKE', 199, 0),
    obs('RING_JUMP', 203, 4),
    ...blockRow(207, 214, 2),
    obs('SPIKE', 211, 3),
    ...blockRow(218, 224, 1),
  ];

  return {
    id: 'level-6',
    name: 'Horizon Supra',
    difficulty: 'Avancé',
    bpm: 144,
    baseSpeed: 1.14,
    lengthGrid: 234,
    theme: LEVEL_THEMES[5],
    obstacles,
    rewardBonus: 340,
  };
}

export const OFFICIAL_LEVELS: LevelDefinition[] = [
  buildLevel1(),
  buildLevel2(),
  buildLevel3(),
  buildLevel4(),
  buildLevel5(),
  buildLevel6(),
];
