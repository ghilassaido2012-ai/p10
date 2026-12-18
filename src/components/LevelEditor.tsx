import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Play,
  Save,
  Trash2,
  Wand2,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { LevelDefinition, Obstacle, ObstacleType } from '../types/game';
import { LEVEL_THEMES } from '../data/levels';
import {
  CEILING_Y,
  GRID_SIZE,
  GROUND_Y,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  drawObstacle,
} from '../rendering/obstacleRenderer';

interface LevelEditorProps {
  initialLevel?: LevelDefinition | null;
  onSaveLevel: (level: LevelDefinition) => void;
  onTestLevel: (level: LevelDefinition) => void;
  onBack: () => void;
}

type ToolId = ObstacleType | 'ERASE';

interface ToolItem {
  id: ToolId;
  label: string;
  category: 'Route' | 'Obstacles' | 'Tremplins' | 'Portails';
  swatch: string;
}

const EDITOR_TOOLS: ToolItem[] = [
  { id: 'BLOCK', label: 'Route / Bloc', category: 'Route', swatch: '#64748B' },
  { id: 'SPIKE', label: 'Pique sol', category: 'Obstacles', swatch: '#EF4444' },
  { id: 'SPIKE_DOWN', label: 'Pique plafond', category: 'Obstacles', swatch: '#F87171' },
  { id: 'SAW', label: 'Scie circulaire', category: 'Obstacles', swatch: '#DC2626' },
  { id: 'PAD_JUMP', label: 'Tremplin saut', category: 'Tremplins', swatch: '#F59E0B' },
  { id: 'PAD_GRAVITY', label: 'Tremplin gravité', category: 'Tremplins', swatch: '#06B6D4' },
  { id: 'RING_JUMP', label: 'Anneau nitro', category: 'Tremplins', swatch: '#FBBF24' },
  { id: 'PORTAL_GLIDER', label: 'Portail planeur', category: 'Portails', swatch: '#38BDF8' },
  { id: 'PORTAL_CAR', label: 'Portail voiture', category: 'Portails', swatch: '#10B981' },
  { id: 'PORTAL_SPEED_2X', label: 'Vitesse 2x', category: 'Portails', swatch: '#F97316' },
  { id: 'PORTAL_SPEED_1X', label: 'Vitesse 1x', category: 'Portails', swatch: '#94A3B8' },
  { id: 'PORTAL_GRAVITY_FLIP', label: 'Gravité inversée', category: 'Portails', swatch: '#F59E0B' },
  { id: 'PORTAL_GRAVITY_NORMAL', label: 'Gravité normale', category: 'Portails', swatch: '#22D3EE' },
  { id: 'ERASE', label: 'Gomme', category: 'Route', swatch: '#475569' },
];

const VISIBLE_COLS = Math.floor(VIRTUAL_WIDTH / GRID_SIZE);
const MAX_ROWS = 10; // gy 0..9

function createStarterObstacles(): Obstacle[] {
  const obs: Obstacle[] = [];
  let idx = 1;
  const add = (type: ObstacleType, gx: number, gy: number) =>
    obs.push({ id: `ed_${Date.now()}_${idx++}`, type, gx, gy, w: 1, h: 1 });

  add('SPIKE', 14, 0);
  for (let gx = 20; gx <= 24; gx++) add('BLOCK', gx, 0);
  add('SPIKE', 23, 1);
  add('PAD_JUMP', 30, 0);
  add('SPIKE', 32, 0);
  add('SPIKE', 33, 0);
  for (let gx = 36; gx <= 40; gx++) add('BLOCK', gx, 2);
  add('RING_JUMP', 44, 3);
  for (let gx = 47; gx <= 52; gx++) add('BLOCK', gx, 2);
  return obs;
}

export const LevelEditor: React.FC<LevelEditorProps> = ({
  initialLevel,
  onSaveLevel,
  onTestLevel,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [levelId] = useState<string>(
    () => initialLevel?.id ?? `custom_${Date.now()}`
  );
  const [name, setName] = useState<string>(
    initialLevel?.name ?? 'Ma Piste Nitro'
  );
  const [lengthGrid, setLengthGrid] = useState<number>(
    initialLevel?.lengthGrid ?? 110
  );
  const [baseSpeed, setBaseSpeed] = useState<number>(
    initialLevel?.baseSpeed ?? 1.0
  );
  const [bpm, setBpm] = useState<number>(initialLevel?.bpm ?? 128);
  const [themeIdx, setThemeIdx] = useState<number>(() => {
    if (!initialLevel) return 0;
    const found = LEVEL_THEMES.findIndex((t) => t.id === initialLevel.theme.id);
    return found >= 0 ? found : 0;
  });

  const [obstacles, setObstacles] = useState<Obstacle[]>(() =>
    initialLevel ? [...initialLevel.obstacles] : createStarterObstacles()
  );
  const [selectedTool, setSelectedTool] = useState<ToolId>('BLOCK');
  const [scrollCol, setScrollCol] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<{ gx: number; gy: number } | null>(
    null
  );
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const paintModeRef = useRef<'none' | 'place' | 'erase'>('none');
  const lastPaintedKeyRef = useRef<string>('');

  const theme = LEVEL_THEMES[themeIdx] ?? LEVEL_THEMES[0];

  const buildLevelObject = (): LevelDefinition => ({
    id: levelId,
    name: name.trim() || 'Piste sans nom',
    difficulty: 'Personnalisé',
    bpm,
    baseSpeed,
    lengthGrid,
    theme,
    obstacles,
    isCustom: true,
    rewardBonus: 80,
  });

  const handleSave = () => {
    onSaveLevel(buildLevelObject());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleTest = () => {
    const built = buildLevelObject();
    onSaveLevel(built);
    onTestLevel(built);
  };

  const applyCellAction = (gx: number, gy: number, mode: 'place' | 'erase') => {
    if (gx < 4 || gx >= lengthGrid || gy < 0 || gy >= MAX_ROWS) return;
    const key = `${gx}_${gy}_${mode}_${selectedTool}`;
    if (lastPaintedKeyRef.current === key) return;
    lastPaintedKeyRef.current = key;

    setObstacles((prev) => {
      const filtered = prev.filter((o) => !(o.gx === gx && o.gy === gy));
      if (mode === 'erase' || selectedTool === 'ERASE') {
        return filtered;
      }
      return [
        ...filtered,
        {
          id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          type: selectedTool,
          gx,
          gy,
          w: 1,
          h: 1,
        },
      ];
    });
  };

  const pointerToGrid = (
    e: React.MouseEvent<HTMLCanvasElement>
  ): { gx: number; gy: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
    const vy = ((e.clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;

    if (vy < CEILING_Y || vy >= GROUND_Y) return null;
    const gx = Math.floor(vx / GRID_SIZE) + scrollCol;
    const gy = Math.floor((GROUND_Y - vy) / GRID_SIZE);
    if (gy < 0 || gy >= MAX_ROWS) return null;
    return { gx, gy };
  };

  // Render editor canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = (now: number) => {
      const timeSec = now / 1000;
      const camX = scrollCol * GRID_SIZE;

      // Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      // Grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= VISIBLE_COLS + 1; c++) {
        const x = c * GRID_SIZE;
        ctx.beginPath();
        ctx.moveTo(x, CEILING_Y);
        ctx.lineTo(x, GROUND_Y);
        ctx.stroke();

        // Column index every 5 columns
        const worldCol = scrollCol + c;
        if (worldCol % 5 === 0) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(`${worldCol}`, x + 4, CEILING_Y - 10);
        }
      }

      for (let r = 0; r <= MAX_ROWS; r++) {
        const y = GROUND_Y - r * GRID_SIZE;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(VIRTUAL_WIDTH, y);
        ctx.stroke();
      }

      // Safe start zone highlight (cols 0..3)
      if (scrollCol < 4) {
        const safeW = (4 - scrollCol) * GRID_SIZE;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.fillRect(0, CEILING_Y, safeW, GROUND_Y - CEILING_Y);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.7)';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('DÉPART', 12, GROUND_Y - 16);
      }

      // Ceiling & Ground
      ctx.fillStyle = theme.groundColor;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, CEILING_Y);
      ctx.fillStyle = theme.groundLine;
      ctx.fillRect(0, CEILING_Y - 3, VIRTUAL_WIDTH, 3);

      ctx.fillStyle = theme.groundColor;
      ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - GROUND_Y);
      ctx.fillStyle = theme.groundLine;
      ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, 4);

      // Finish line marker
      const finishScreenX = lengthGrid * GRID_SIZE - camX;
      if (finishScreenX >= -20 && finishScreenX <= VIRTUAL_WIDTH + 20) {
        ctx.fillStyle = '#10B981';
        ctx.fillRect(finishScreenX, CEILING_Y, 4, GROUND_Y - CEILING_Y);
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillText('ARRIVÉE', finishScreenX + 8, CEILING_Y + 24);
      }

      // Draw placed obstacles
      for (const obs of obstacles) {
        const screenX = obs.gx * GRID_SIZE - camX;
        if (screenX + GRID_SIZE < 0 || screenX > VIRTUAL_WIDTH) continue;
        drawObstacle(ctx, obs, screenX, timeSec, theme);
      }

      // Hover preview
      if (hoverCell && hoverCell.gx >= 4 && hoverCell.gx < lengthGrid) {
        const hx = (hoverCell.gx - scrollCol) * GRID_SIZE;
        const hy = GROUND_Y - (hoverCell.gy + 1) * GRID_SIZE;
        ctx.save();
        if (selectedTool === 'ERASE') {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(hx + 2, hy + 2, GRID_SIZE - 4, GRID_SIZE - 4);
        } else {
          ctx.globalAlpha = 0.55;
          drawObstacle(
            ctx,
            { id: 'preview', type: selectedTool, gx: hoverCell.gx, gy: hoverCell.gy },
            hx,
            timeSec,
            theme
          );
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.strokeRect(hx + 1, hy + 1, GRID_SIZE - 2, GRID_SIZE - 2);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [hoverCell, lengthGrid, obstacles, scrollCol, selectedTool, theme]);

  const maxScrollCol = Math.max(0, lengthGrid - VISIBLE_COLS + 6);

  return (
    <div className="w-full max-w-[1340px] mx-auto px-4 sm:px-6 py-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              Éditeur de Piste
            </h1>
            <p className="text-xs text-slate-400">
              Clic gauche pour placer · Clic droit pour effacer · Glissez pour tracer en continu
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setObstacles(createStarterObstacles())}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Modèle</span>
          </button>
          <button
            onClick={() => setObstacles([])}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Tout vider</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Sauvegardé</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Sauvegarder</span>
              </>
            )}
          </button>
          <button
            onClick={handleTest}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Tester la piste</span>
          </button>
        </div>
      </div>

      {/* Track Settings Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 p-4 bg-slate-900/70 border border-slate-800 rounded-xl">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-400">Nom du circuit</span>
          <input
            type="text"
            value={name}
            maxLength={32}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-400">
            Longueur ({lengthGrid} blocs)
          </span>
          <input
            type="range"
            min={60}
            max={240}
            step={10}
            value={lengthGrid}
            onChange={(e) => setLengthGrid(Number(e.target.value))}
            className="mt-2 accent-amber-500 cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-400">Vitesse & Tempo</span>
          <select
            value={`${baseSpeed}_${bpm}`}
            onChange={(e) => {
              const [spd, b] = e.target.value.split('_').map(Number);
              setBaseSpeed(spd);
              setBpm(b);
            }}
            className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
          >
            <option value="1_124">Normale (1.0x · 124 BPM)</option>
            <option value="1.12_136">Rapide (1.12x · 136 BPM)</option>
            <option value="1.22_148">Turbo (1.22x · 148 BPM)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-400">Ambiance visuelle</span>
          <select
            value={themeIdx}
            onChange={(e) => setThemeIdx(Number(e.target.value))}
            className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
          >
            {LEVEL_THEMES.map((t, idx) => (
              <option key={t.id} value={idx}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Tool Palette */}
      <div className="mb-4 p-3 bg-slate-900/70 border border-slate-800 rounded-xl">
        <div className="flex flex-wrap gap-2">
          {EDITOR_TOOLS.map((tool) => {
            const active = selectedTool === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => setSelectedTool(tool.id)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: tool.swatch }}
                />
                <span>
                  {tool.id === 'ERASE' ? (
                    <span className="inline-flex items-center gap-1">
                      <Eraser className="w-3.5 h-3.5" />
                      {tool.label}
                    </span>
                  ) : (
                    tool.label
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editor Grid Canvas */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-xl">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_WIDTH}
          height={VIRTUAL_HEIGHT}
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={(e) => {
            const cell = pointerToGrid(e);
            const mode = e.button === 2 ? 'erase' : 'place';
            paintModeRef.current = mode;
            lastPaintedKeyRef.current = '';
            if (cell) applyCellAction(cell.gx, cell.gy, mode);
          }}
          onMouseMove={(e) => {
            const cell = pointerToGrid(e);
            setHoverCell(cell);
            if (cell && paintModeRef.current !== 'none') {
              applyCellAction(cell.gx, cell.gy, paintModeRef.current);
            }
          }}
          onMouseUp={() => {
            paintModeRef.current = 'none';
            lastPaintedKeyRef.current = '';
          }}
          onMouseLeave={() => {
            paintModeRef.current = 'none';
            lastPaintedKeyRef.current = '';
            setHoverCell(null);
          }}
          onWheel={(e) => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
              e.preventDefault();
              const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
              setScrollCol((c) =>
                Math.max(0, Math.min(maxScrollCol, c + Math.sign(delta) * 2))
              );
            }
          }}
          className="w-full h-full block cursor-crosshair"
        />
      </div>

      {/* Horizontal Timeline Scrubber */}
      <div className="mt-3 flex items-center gap-3 p-3 bg-slate-900/70 border border-slate-800 rounded-xl">
        <button
          onClick={() => setScrollCol((c) => Math.max(0, c - 8))}
          aria-label="Défiler vers la gauche"
          className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <input
          type="range"
          min={0}
          max={maxScrollCol}
          value={scrollCol}
          onChange={(e) => setScrollCol(Number(e.target.value))}
          className="flex-1 accent-amber-500 cursor-pointer"
        />

        <button
          onClick={() => setScrollCol((c) => Math.min(maxScrollCol, c + 8))}
          aria-label="Défiler vers la droite"
          className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="font-mono-tabular text-xs text-slate-400 whitespace-nowrap pl-2">
          Colonne {scrollCol} / {lengthGrid} · {obstacles.length} éléments
        </div>
      </div>
    </div>
  );
};
