import React, { useState } from 'react';
import { ArrowLeft, Check, Lock, Sparkles, Plane, Car as CarIcon } from 'lucide-react';
import {
  CAR_MODELS,
  DECAL_OPTIONS,
  PAINT_LIVERIES,
  UNDERGLOW_OPTIONS,
  WHEEL_OPTIONS,
} from '../data/cars';
import {
  CarBodyId,
  DecalId,
  PlayerSaveData,
  VehicleMode,
  WheelStyleId,
} from '../types/game';
import { CarPreviewCanvas } from './CarPreviewCanvas';
import { soundEngine } from '../audio/soundEngine';

interface GarageViewProps {
  save: PlayerSaveData;
  onSelectOrBuyCar: (carId: CarBodyId) => void;
  onSelectOrBuyPaint: (paintId: string) => void;
  onSelectOrBuyUnderglow: (glowId: string) => void;
  onSelectOrBuyDecal: (decalId: DecalId) => void;
  onSelectOrBuyWheel: (wheelId: WheelStyleId) => void;
  onBack: () => void;
}

export const GarageView: React.FC<GarageViewProps> = ({
  save,
  onSelectOrBuyCar,
  onSelectOrBuyPaint,
  onSelectOrBuyUnderglow,
  onSelectOrBuyDecal,
  onSelectOrBuyWheel,
  onBack,
}) => {
  const [inspectedCarId, setInspectedCarId] = useState<CarBodyId>(save.selectedCar);
  const [previewMode, setPreviewMode] = useState<VehicleMode>('CAR');

  const inspectedCar =
    CAR_MODELS.find((c) => c.id === inspectedCarId) ?? CAR_MODELS[0];
  const activePaint =
    PAINT_LIVERIES.find((p) => p.id === save.selectedPaint) ?? PAINT_LIVERIES[0];
  const activeGlow =
    UNDERGLOW_OPTIONS.find((u) => u.id === save.selectedUnderglow) ??
    UNDERGLOW_OPTIONS[0];
  const activeWheel =
    WHEEL_OPTIONS.find((w) => w.id === save.selectedWheel) ?? WHEEL_OPTIONS[0];

  const isCarUnlocked = save.unlockedCars.includes(inspectedCar.id);
  const isCarSelected = save.selectedCar === inspectedCar.id;
  const canAffordCar = save.points >= inspectedCar.price;

  const handleCarAction = () => {
    if (isCarUnlocked || canAffordCar) {
      if (!isCarUnlocked) soundEngine.playUnlock();
      onSelectOrBuyCar(inspectedCar.id);
    }
  };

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
              Garage & Personnalisation
            </h1>
            <p className="text-sm text-slate-400">
              Débloquez des châssis, peintures, motifs, jantes et néons grâce aux Points Nitro.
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Showroom Preview + Stats */}
        <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-xl p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-xs text-slate-400">{inspectedCar.category}</div>
              <h2 className="font-display text-2xl font-bold text-white">
                {inspectedCar.name}
              </h2>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
              <button
                onClick={() => setPreviewMode('CAR')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  previewMode === 'CAR'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CarIcon className="w-3.5 h-3.5" />
                <span>Route</span>
              </button>
              <button
                onClick={() => setPreviewMode('GLIDER')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  previewMode === 'GLIDER'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Plane className="w-3.5 h-3.5" />
                <span>Planeur</span>
              </button>
            </div>
          </div>

          <CarPreviewCanvas
            bodyId={inspectedCar.id}
            paint={activePaint}
            underglowColor={activeGlow.color}
            decal={save.selectedDecal}
            wheelStyle={activeWheel}
            mode={previewMode}
            width={460}
            height={210}
            className="w-full h-auto mb-4"
          />

          <p className="text-sm text-slate-300 mb-5 leading-relaxed">
            {inspectedCar.description}
          </p>

          <div className="space-y-3 mb-6">
            <StatBar
              label="Agilité de saut"
              value={inspectedCar.stats.agility}
              detail={`+${Math.round((inspectedCar.jumpMultiplier - 1) * 100)}% impulsion`}
            />
            <StatBar
              label="Aérodynamisme planeur"
              value={inspectedCar.stats.aero}
              detail={`+${Math.round((inspectedCar.gliderControl - 1) * 100)}% portance`}
            />
            <StatBar
              label="Rendement Points Nitro"
              value={inspectedCar.stats.turboBonus}
              detail={`x${inspectedCar.pointsMultiplier.toFixed(2)} gains`}
            />
          </div>

          <button
            onClick={handleCarAction}
            disabled={!isCarUnlocked && !canAffordCar}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              isCarSelected
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 cursor-default'
                : isCarUnlocked
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                : canAffordCar
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            {isCarSelected ? (
              <>
                <Check className="w-4 h-4" />
                <span>Véhicule équipé</span>
              </>
            ) : isCarUnlocked ? (
              <span>Équiper ce véhicule</span>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Débloquer pour {inspectedCar.price} PTS</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Chassis + Looks Sections */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              Châssis disponibles
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CAR_MODELS.map((model) => {
                const unlocked = save.unlockedCars.includes(model.id);
                const equipped = save.selectedCar === model.id;
                const inspecting = inspectedCarId === model.id;
                return (
                  <button
                    key={model.id}
                    onClick={() => setInspectedCarId(model.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      inspecting
                        ? 'bg-slate-800/90 border-amber-500'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-white">
                        {model.name}
                      </span>
                      <span
                        className={`font-mono-tabular text-xs font-medium ${
                          equipped
                            ? 'text-emerald-400'
                            : unlocked
                            ? 'text-slate-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {equipped
                          ? 'Équipé'
                          : unlocked
                          ? 'Acquis'
                          : `${model.price} PTS`}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {model.category} · Gains x{model.pointsMultiplier.toFixed(2)}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              Peintures carrosserie
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PAINT_LIVERIES.map((p) => {
                const unlocked = save.unlockedPaints.includes(p.id);
                const equipped = save.selectedPaint === p.id;
                const affordable = save.points >= p.price;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      if (unlocked || affordable) {
                        if (!unlocked) soundEngine.playUnlock();
                        onSelectOrBuyPaint(p.id);
                      }
                    }}
                    disabled={!unlocked && !affordable}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                      equipped
                        ? 'bg-slate-800 border-amber-500 cursor-default'
                        : unlocked || affordable
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-md border border-white/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${p.primary} 55%, ${p.secondary} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {p.name}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        {equipped
                          ? 'Équipée'
                          : unlocked
                          ? 'Acquise'
                          : `${p.price} PTS`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              Motifs & Stickers
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DECAL_OPTIONS.map((d) => {
                const unlocked = save.unlockedDecals.includes(d.id);
                const equipped = save.selectedDecal === d.id;
                const affordable = save.points >= d.price;
                return (
                  <button
                    key={d.id}
                    onClick={() => {
                      if (unlocked || affordable) {
                        if (!unlocked) soundEngine.playUnlock();
                        onSelectOrBuyDecal(d.id);
                      }
                    }}
                    disabled={!unlocked && !affordable}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      equipped
                        ? 'bg-slate-800 border-amber-500 cursor-default'
                        : unlocked || affordable
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white truncate">
                      {d.name}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-slate-400">
                      {equipped
                        ? 'Équipé'
                        : unlocked
                        ? 'Acquis'
                        : `${d.price} PTS`}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              Jantes & Roues
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {WHEEL_OPTIONS.map((w) => {
                const unlocked = save.unlockedWheels.includes(w.id);
                const equipped = save.selectedWheel === w.id;
                const affordable = save.points >= w.price;
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      if (unlocked || affordable) {
                        if (!unlocked) soundEngine.playUnlock();
                        onSelectOrBuyWheel(w.id);
                      }
                    }}
                    disabled={!unlocked && !affordable}
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-colors ${
                      equipped
                        ? 'bg-slate-800 border-amber-500 cursor-default'
                        : unlocked || affordable
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border-4 border-slate-950 shrink-0"
                      style={{ backgroundColor: w.rimColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {w.name}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        {equipped
                          ? 'Équipées'
                          : unlocked
                          ? 'Acquises'
                          : `${w.price} PTS`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-xl font-bold text-white mb-4">
              Éclairage sous-caisse
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {UNDERGLOW_OPTIONS.map((glow) => {
                const unlocked = save.unlockedUnderglows.includes(glow.id);
                const equipped = save.selectedUnderglow === glow.id;
                const affordable = save.points >= glow.price;
                return (
                  <button
                    key={glow.id}
                    onClick={() => {
                      if (unlocked || affordable) {
                        if (!unlocked) soundEngine.playUnlock();
                        onSelectOrBuyUnderglow(glow.id);
                      }
                    }}
                    disabled={!unlocked && !affordable}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                      equipped
                        ? 'bg-slate-800 border-amber-500 cursor-default'
                        : unlocked || affordable
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-white/20 shrink-0"
                      style={{
                        backgroundColor: glow.color ?? '#1E293B',
                        boxShadow: glow.color
                          ? `0 0 10px ${glow.color}`
                          : undefined,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {glow.name}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        {equipped
                          ? 'Équipé'
                          : unlocked
                          ? 'Acquis'
                          : `${glow.price} PTS`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

interface StatBarProps {
  label: string;
  value: number;
  detail: string;
}

const StatBar: React.FC<StatBarProps> = ({ label, value, detail }) => (
  <div>
    <div className="flex items-center justify-between text-xs mb-1">
      <span className="text-slate-300 font-medium">{label}</span>
      <span className="font-mono-tabular text-slate-400">
        {value}/10 · {detail}
      </span>
    </div>
    <div className="h-2 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
      <div
        className="h-full bg-amber-500 rounded-full transition-[width] duration-200"
        style={{ width: `${value * 10}%` }}
      />
    </div>
  </div>
);
