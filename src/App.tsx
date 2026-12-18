import { useCallback, useEffect, useState } from 'react';
import {
  Play,
  Wrench,
  Car as CarIcon,
  Volume2,
  VolumeX,
  CheckCircle2,
  Trash2,
  Plus,
  Pencil,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  AchievementDefinition,
  CarBodyId,
  DecalId,
  GameScreen,
  LevelDefinition,
  PlayerSaveData,
  WheelStyleId,
} from './types/game';
import {
  CAR_MODELS,
  DECAL_OPTIONS,
  PAINT_LIVERIES,
  UNDERGLOW_OPTIONS,
  WHEEL_OPTIONS,
} from './data/cars';
import { OFFICIAL_LEVELS } from './data/levels';
import { ACHIEVEMENTS, evaluateNewAchievements } from './data/achievements';
import {
  deleteCustomLevel,
  loadSaveData,
  saveCustomLevel,
  writeSaveData,
} from './utils/storage';
import { soundEngine } from './audio/soundEngine';
import { GameCanvas } from './components/GameCanvas';
import { GarageView } from './components/GarageView';
import { LevelEditor } from './components/LevelEditor';
import { CarPreviewCanvas } from './components/CarPreviewCanvas';
import { TrophiesView } from './components/TrophiesView';

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(
    OFFICIAL_LEVELS[0]
  );
  const [editingLevel, setEditingLevel] = useState<LevelDefinition | null>(
    null
  );
  const [isEditorTest, setIsEditorTest] = useState<boolean>(false);
  const [toastQueue, setToastQueue] = useState<AchievementDefinition[]>([]);

  useEffect(() => {
    soundEngine.setMuted(save.muted);
  }, [save.muted]);

  // Auto-dismiss trophy toast after 4.2s
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastQueue((q) => q.slice(1));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toastQueue]);

  const activeCar =
    CAR_MODELS.find((c) => c.id === save.selectedCar) ?? CAR_MODELS[0];
  const activePaint =
    PAINT_LIVERIES.find((p) => p.id === save.selectedPaint) ?? PAINT_LIVERIES[0];
  const activeGlow =
    UNDERGLOW_OPTIONS.find((u) => u.id === save.selectedUnderglow) ??
    UNDERGLOW_OPTIONS[0];
  const activeWheel =
    WHEEL_OPTIONS.find((w) => w.id === save.selectedWheel) ?? WHEEL_OPTIONS[0];

  const updateSaveAndCheckTrophies = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSave((prev) => {
        const draft = updater(prev);
        const { newlyUnlocked, bonusPoints } = evaluateNewAchievements(draft);
        const finalSave: PlayerSaveData =
          newlyUnlocked.length > 0
            ? {
                ...draft,
                points: draft.points + bonusPoints,
                unlockedAchievements: [
                  ...draft.unlockedAchievements,
                  ...newlyUnlocked.map((a) => a.id),
                ],
              }
            : draft;

        writeSaveData(finalSave);
        if (newlyUnlocked.length > 0) {
          soundEngine.playUnlock();
          setToastQueue((q) => [...q, ...newlyUnlocked]);
        }
        return finalSave;
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    updateSaveAndCheckTrophies((prev) => {
      const muted = !prev.muted;
      soundEngine.setMuted(muted);
      return { ...prev, muted };
    });
  }, [updateSaveAndCheckTrophies]);

  const handleProgressUpdate = useCallback(
    (
      levelId: string,
      percent: number,
      completed: boolean,
      practiceMode: boolean,
      isAttemptEnd: boolean,
      flawlessRun: boolean
    ): number => {
      if (!isAttemptEnd) return 0;

      let pointsAwarded = 0;
      const levelObj =
        OFFICIAL_LEVELS.find((l) => l.id === levelId) ??
        save.customLevels.find((l) => l.id === levelId);

      const prevProg = save.levelProgress[levelId] ?? {
        bestPercent: 0,
        attempts: 0,
        completed: false,
        practiceCompleted: false,
        flawlessCompleted: false,
      };

      const mult = activeCar.pointsMultiplier;

      if (!practiceMode) {
        const newBest = Math.max(prevProg.bestPercent, percent);
        const deltaPct = Math.max(0, newBest - prevProg.bestPercent);
        pointsAwarded += Math.round(deltaPct * 2 * mult);

        if (completed && !prevProg.completed) {
          pointsAwarded += Math.round((levelObj?.rewardBonus ?? 100) * mult);
        } else if (completed) {
          pointsAwarded += Math.round(45 * mult);
        } else if (percent >= 15) {
          pointsAwarded += Math.round(14 * mult);
        }
      } else if (completed) {
        pointsAwarded += Math.round(30 * mult);
      }

      updateSaveAndCheckTrophies((prev) => {
        const cur = prev.levelProgress[levelId] ?? {
          bestPercent: 0,
          attempts: 0,
          completed: false,
          practiceCompleted: false,
          flawlessCompleted: false,
        };
        const becameFlawless = Boolean(flawlessRun && completed && !practiceMode);
        return {
          ...prev,
          points: prev.points + pointsAwarded,
          totalAttempts: prev.totalAttempts + 1,
          levelProgress: {
            ...prev.levelProgress,
            [levelId]: {
              bestPercent: practiceMode
                ? cur.bestPercent
                : Math.max(cur.bestPercent, percent),
              attempts: cur.attempts + 1,
              completed: cur.completed || (completed && !practiceMode),
              practiceCompleted:
                cur.practiceCompleted || (completed && practiceMode),
              flawlessCompleted: Boolean(cur.flawlessCompleted || becameFlawless),
            },
          },
        };
      });

      return pointsAwarded;
    },
    [
      activeCar.pointsMultiplier,
      save.customLevels,
      save.levelProgress,
      updateSaveAndCheckTrophies,
    ]
  );

  const handleSelectOrBuyCar = (carId: CarBodyId) => {
    const model = CAR_MODELS.find((c) => c.id === carId);
    if (!model) return;
    updateSaveAndCheckTrophies((prev) => {
      if (prev.unlockedCars.includes(carId)) {
        return { ...prev, selectedCar: carId };
      }
      if (prev.points < model.price) return prev;
      return {
        ...prev,
        points: prev.points - model.price,
        unlockedCars: [...prev.unlockedCars, carId],
        selectedCar: carId,
      };
    });
  };

  const handleSelectOrBuyPaint = (paintId: string) => {
    const paint = PAINT_LIVERIES.find((p) => p.id === paintId);
    if (!paint) return;
    updateSaveAndCheckTrophies((prev) => {
      if (prev.unlockedPaints.includes(paintId)) {
        return { ...prev, selectedPaint: paintId };
      }
      if (prev.points < paint.price) return prev;
      return {
        ...prev,
        points: prev.points - paint.price,
        unlockedPaints: [...prev.unlockedPaints, paintId],
        selectedPaint: paintId,
      };
    });
  };

  const handleSelectOrBuyUnderglow = (glowId: string) => {
    const glow = UNDERGLOW_OPTIONS.find((u) => u.id === glowId);
    if (!glow) return;
    updateSaveAndCheckTrophies((prev) => {
      if (prev.unlockedUnderglows.includes(glowId)) {
        return { ...prev, selectedUnderglow: glowId };
      }
      if (prev.points < glow.price) return prev;
      return {
        ...prev,
        points: prev.points - glow.price,
        unlockedUnderglows: [...prev.unlockedUnderglows, glowId],
        selectedUnderglow: glowId,
      };
    });
  };

  const handleSelectOrBuyDecal = (decalId: DecalId) => {
    const decal = DECAL_OPTIONS.find((d) => d.id === decalId);
    if (!decal) return;
    updateSaveAndCheckTrophies((prev) => {
      if (prev.unlockedDecals.includes(decalId)) {
        return { ...prev, selectedDecal: decalId };
      }
      if (prev.points < decal.price) return prev;
      return {
        ...prev,
        points: prev.points - decal.price,
        unlockedDecals: [...prev.unlockedDecals, decalId],
        selectedDecal: decalId,
      };
    });
  };

  const handleSelectOrBuyWheel = (wheelId: WheelStyleId) => {
    const wheel = WHEEL_OPTIONS.find((w) => w.id === wheelId);
    if (!wheel) return;
    updateSaveAndCheckTrophies((prev) => {
      if (prev.unlockedWheels.includes(wheelId)) {
        return { ...prev, selectedWheel: wheelId };
      }
      if (prev.points < wheel.price) return prev;
      return {
        ...prev,
        points: prev.points - wheel.price,
        unlockedWheels: [...prev.unlockedWheels, wheelId],
        selectedWheel: wheelId,
      };
    });
  };

  const launchLevel = (level: LevelDefinition, fromEditor = false) => {
    setActiveLevel(level);
    setIsEditorTest(fromEditor);
    setScreen('PLAYING');
  };

  const totalCompleted = OFFICIAL_LEVELS.filter(
    (l) => save.levelProgress[l.id]?.completed
  ).length;
  const activeToast = toastQueue[0] ?? null;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="w-full border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => {
              soundEngine.stopMusic();
              setScreen('MENU');
            }}
            className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nitro Dash
          </button>

          <nav className="flex items-center gap-5 sm:gap-6 text-sm font-medium text-slate-300">
            <button
              onClick={() => {
                soundEngine.stopMusic();
                setScreen('MENU');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'MENU' ? 'text-amber-400' : ''
              }`}
            >
              Circuits
            </button>
            <button
              onClick={() => {
                soundEngine.stopMusic();
                setScreen('GARAGE');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'GARAGE' ? 'text-amber-400' : ''
              }`}
            >
              Garage
            </button>
            <button
              onClick={() => {
                soundEngine.stopMusic();
                setScreen('TROPHIES');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'TROPHIES' ? 'text-amber-400' : ''
              }`}
            >
              Trophées
            </button>
            <button
              onClick={() => {
                soundEngine.stopMusic();
                setEditingLevel(null);
                setScreen('EDITOR');
              }}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'EDITOR' ? 'text-amber-400' : ''
              }`}
            >
              Éditeur
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleToggleMute}
              aria-label={save.muted ? 'Activer le son' : 'Couper le son'}
              className="p-2 text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              {save.muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => launchLevel(OFFICIAL_LEVELS[0], false)}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Piloter
            </button>
          </div>
        </div>
      </header>

      {/* Trophy Unlocked Toast */}
      {activeToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 border border-amber-500/50 rounded-xl p-4 shadow-2xl flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-400">
              Trophée débloqué · +{activeToast.rewardPoints} PTS
            </div>
            <div className="font-display text-lg font-bold text-white truncate">
              {activeToast.title}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'MENU' && (
          <div className="max-w-[1300px] mx-auto px-4 sm:px-6 py-8 space-y-10">
            {/* Hero Showroom Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-slate-900/70 border border-slate-800 rounded-xl p-6">
              <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
                    <span>Arcade Rythmique Automobile</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {totalCompleted}/{OFFICIAL_LEVELS.length} circuits terminés
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {save.unlockedAchievements.length}/{ACHIEVEMENTS.length} trophées
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-amber-400 font-semibold">
                      {save.points} PTS Nitro
                    </span>
                  </div>
                  <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.05] text-balance mb-3">
                    Sautez, planez et survolez les obstacles au rythme du bitume
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                    Pilotez votre voiture sur 6 pistes progressives, débloquez châssis, peintures, motifs et jantes au garage, collectionnez les trophées ou créez vos propres circuits.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => launchLevel(OFFICIAL_LEVELS[0], false)}
                    className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Lancer une course</span>
                  </button>
                  <button
                    onClick={() => setScreen('GARAGE')}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CarIcon className="w-4 h-4" />
                    <span>Garage ({activeCar.name})</span>
                  </button>
                  <button
                    onClick={() => setScreen('TROPHIES')}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-950 text-slate-200 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Trophées</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditingLevel(null);
                      setScreen('EDITOR');
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-950 text-slate-200 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>Éditeur</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="font-medium text-slate-200">
                    {activeCar.name} · {activePaint.name}
                  </span>
                  <span className="font-mono-tabular text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Gains x{activeCar.pointsMultiplier.toFixed(2)}
                  </span>
                </div>
                <CarPreviewCanvas
                  bodyId={activeCar.id}
                  paint={activePaint}
                  underglowColor={activeGlow.color}
                  decal={save.selectedDecal}
                  wheelStyle={activeWheel}
                  width={420}
                  height={175}
                  className="w-full h-auto"
                />
              </div>
            </section>

            {/* Official Levels (6 tracks) */}
            <section>
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h2 className="font-display text-2xl font-bold text-white">
                  Circuits officiels ({OFFICIAL_LEVELS.length})
                </h2>
                <span className="text-xs text-slate-400">
                  Difficulté progressive · Mode Entraînement inclus
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {OFFICIAL_LEVELS.map((lvl, index) => {
                  const prog = save.levelProgress[lvl.id];
                  const best = prog?.bestPercent ?? 0;
                  const completed = prog?.completed ?? false;
                  return (
                    <div
                      key={lvl.id}
                      className="flex flex-col justify-between bg-slate-900/75 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                          <span>
                            0{index + 1}. {lvl.difficulty} · {lvl.bpm} BPM
                          </span>
                          {completed && (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Terminé
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-2xl font-bold text-white mb-3">
                          {lvl.name}
                        </h3>

                        <div className="mb-4">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-slate-400">Record</span>
                            <span className="font-mono-tabular font-semibold text-slate-200">
                              {best}%
                            </span>
                          </div>
                          <div className="h-2 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-[width] duration-200 ${
                                completed ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${best}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                        <span className="font-mono-tabular text-xs text-slate-400">
                          {prog?.attempts ?? 0} essais · +{lvl.rewardBonus} PTS
                        </span>
                        <button
                          onClick={() => launchLevel(lvl, false)}
                          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Jouer</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Custom Tracks from Level Editor */}
            <section>
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Mes pistes personnalisées
                  </h2>
                  <p className="text-xs text-slate-400">
                    Créez, testez et sauvegardez vos propres circuits dans l’éditeur.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingLevel(null);
                    setScreen('EDITOR');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-800 text-white border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nouvelle piste</span>
                </button>
              </div>

              {save.customLevels.length === 0 ? (
                <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-xl p-8 text-center">
                  <p className="text-sm text-slate-400 mb-3">
                    Aucune piste personnalisée enregistrée pour le moment.
                  </p>
                  <button
                    onClick={() => {
                      setEditingLevel(null);
                      setScreen('EDITOR');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Ouvrir l’éditeur</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {save.customLevels.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="flex flex-col justify-between bg-slate-900/75 border border-slate-800 rounded-xl p-5"
                    >
                      <div>
                        <div className="text-xs text-slate-400 mb-1">
                          {lvl.theme.name} · {lvl.obstacles.length} éléments · {lvl.bpm} BPM
                        </div>
                        <h3 className="font-display text-2xl font-bold text-white mb-4">
                          {lvl.name}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingLevel(lvl);
                              setScreen('EDITOR');
                            }}
                            title="Modifier"
                            className="p-2 text-slate-300 bg-slate-950 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              updateSaveAndCheckTrophies((prev) =>
                                deleteCustomLevel(prev, lvl.id)
                              )
                            }
                            title="Supprimer"
                            className="p-2 text-rose-400 bg-slate-950 border border-slate-800 rounded-lg hover:bg-rose-500/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => launchLevel(lvl, false)}
                          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Jouer</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {screen === 'GARAGE' && (
          <GarageView
            save={save}
            onSelectOrBuyCar={handleSelectOrBuyCar}
            onSelectOrBuyPaint={handleSelectOrBuyPaint}
            onSelectOrBuyUnderglow={handleSelectOrBuyUnderglow}
            onSelectOrBuyDecal={handleSelectOrBuyDecal}
            onSelectOrBuyWheel={handleSelectOrBuyWheel}
            onBack={() => setScreen('MENU')}
          />
        )}

        {screen === 'TROPHIES' && (
          <TrophiesView save={save} onBack={() => setScreen('MENU')} />
        )}

        {screen === 'EDITOR' && (
          <LevelEditor
            initialLevel={editingLevel}
            onSaveLevel={(lvl) => {
              setEditingLevel(lvl);
              updateSaveAndCheckTrophies((prev) => saveCustomLevel(prev, lvl));
            }}
            onTestLevel={(lvl) => {
              setEditingLevel(lvl);
              updateSaveAndCheckTrophies((prev) => saveCustomLevel(prev, lvl));
              launchLevel(lvl, true);
            }}
            onBack={() => setScreen('MENU')}
          />
        )}

        {screen === 'PLAYING' && (
          <GameCanvas
            level={activeLevel}
            car={activeCar}
            paint={activePaint}
            underglow={activeGlow}
            decal={save.selectedDecal}
            wheelStyle={activeWheel}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onExit={() => setScreen('MENU')}
            onProgressUpdate={handleProgressUpdate}
            isEditorTest={isEditorTest}
            onBackToEditor={() => setScreen('EDITOR')}
          />
        )}
      </main>
    </div>
  );
}
