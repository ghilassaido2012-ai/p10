import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Sparkles, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { AchievementDefinition, PlayerSaveData } from '../types/game';

interface TrophiesViewProps {
  save: PlayerSaveData;
  onBack: () => void;
}

type FilterCategory = 'Tous' | AchievementDefinition['category'];

export const TrophiesView: React.FC<TrophiesViewProps> = ({ save, onBack }) => {
  const [filter, setFilter] = useState<FilterCategory>('Tous');

  const unlockedCount = ACHIEVEMENTS.filter((a) =>
    save.unlockedAchievements.includes(a.id)
  ).length;
  const totalRewardEarned = ACHIEVEMENTS.filter((a) =>
    save.unlockedAchievements.includes(a.id)
  ).reduce((sum, a) => sum + a.rewardPoints, 0);

  const visibleList =
    filter === 'Tous'
      ? ACHIEVEMENTS
      : ACHIEVEMENTS.filter((a) => a.category === filter);

  const categories: FilterCategory[] = [
    'Tous',
    'Course',
    'Maîtrise',
    'Collection',
    'Création',
  ];

  return (
    <div className="w-full max-w-[1300px] mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <div>
            <h1 className="font-display text-3xl font-bold text-white leading-tight">
              Succès & Trophées
            </h1>
            <p className="text-sm text-slate-400">
              {unlockedCount} / {ACHIEVEMENTS.length} trophées débloqués ·{' '}
              <span className="font-mono-tabular text-amber-400">
                {totalRewardEarned} PTS
              </span>{' '}
              remportés en récompenses
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-lg">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="font-mono-tabular text-base font-bold text-white">
            {save.points} PTS
          </span>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              filter === cat
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Trophies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleList.map((ach) => {
          const unlocked = save.unlockedAchievements.includes(ach.id);
          const rawProgress = ach.getProgress(save);
          const clamped = Math.min(ach.target, rawProgress);
          const pct = Math.round((clamped / ach.target) * 100);

          const tierColor =
            ach.tier === 'Or'
              ? 'text-amber-400'
              : ach.tier === 'Argent'
              ? 'text-slate-200'
              : 'text-orange-400';

          return (
            <div
              key={ach.id}
              className={`flex flex-col justify-between p-5 rounded-xl border transition-colors ${
                unlocked
                  ? 'bg-slate-900/90 border-emerald-500/40'
                  : 'bg-slate-900/50 border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                        unlocked
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      {unlocked ? (
                        <Trophy className="w-5 h-5" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className={tierColor}>Trophée {ach.tier}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ach.category}</span>
                      </div>
                      <h2 className="font-display text-xl font-bold text-white leading-snug">
                        {ach.title}
                      </h2>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-sm font-bold text-amber-400">
                      +{ach.rewardPoints} PTS
                    </div>
                    {unlocked && (
                      <div className="inline-flex items-center gap-1 text-xs text-emerald-400 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Débloqué</span>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-300 mb-4">{ach.description}</p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Progression</span>
                  <span className="font-mono-tabular text-slate-200">
                    {clamped} / {ach.target}
                  </span>
                </div>
                <div className="h-2 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-200 ${
                      unlocked ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
