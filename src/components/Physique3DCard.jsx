import { useEffect, useState } from 'react';
import { LANDMARKS } from '../data/landmarks.js';
import { formatWeight, formatHeight, kgToLb, lbToKg, bmi, bmiCategory } from '../lib/units.js';
import MuscleDiagram3D from './MuscleDiagram3D.jsx';
import { Activity, Camera, Flame, Scale, Sparkles } from 'lucide-react';

const STATE_BADGE = {
  recovered: { label: 'Ready', badge: 'text-blue-300 bg-blue-500/20 border-blue-400/40' },
  recovering: { label: 'Recovering', badge: 'text-amber-300 bg-amber-500/20 border-amber-400/40' },
  fatigued: { label: 'High fatigue', badge: 'text-red-300 bg-red-500/20 border-red-400/40' },
  untrained: { label: 'Untrained', badge: 'text-slate-300 bg-white/10 border-white/15' },
};

export default function Physique3DCard({ profile, recovery, volume, todaysPhysiquePhotos = [], onLogWeight, onOpenCoach }) {
  const [selectedMuscle, setSelectedMuscle] = useState('Chest');
  const [weightInput, setWeightInput] = useState(() =>
    profile.weightUnit === 'lb' ? kgToLb(profile.weightKg).toFixed(1) : profile.weightKg.toFixed(1)
  );
  const [bfInput, setBfInput] = useState(() => (profile.bodyFatPct != null ? String(profile.bodyFatPct) : ''));

  useEffect(() => {
    setWeightInput(profile.weightUnit === 'lb' ? kgToLb(profile.weightKg).toFixed(1) : profile.weightKg.toFixed(1));
  }, [profile.weightKg, profile.weightUnit]);

  const b = bmi(profile.weightKg, profile.heightCm);
  const leanMassKg = profile.bodyFatPct != null ? profile.weightKg * (1 - profile.bodyFatPct / 100) : null;
  const activeState = recovery[selectedMuscle]?.state || 'untrained';
  const activeStyle = STATE_BADGE[activeState];
  const activeVol = volume[selectedMuscle] ?? 0;
  const activeLandmark = LANDMARKS[selectedMuscle];

  const submitWeight = (e) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!Number.isFinite(num) || num <= 0) return;
    const kg = profile.weightUnit === 'lb' ? lbToKg(num) : num;
    if (kg < 25 || kg > 350) return;
    const bf = bfInput === '' ? null : Number(bfInput);
    onLogWeight(kg, bf !== null && Number.isFinite(bf) && bf >= 3 && bf <= 60 ? bf : null);
  };

  return (
    <div className="surface-3d-dark tilt-3d overflow-hidden p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between text-xs tracking-tight text-slate-400">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-blue-600/25 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-300 ring-1 ring-inset ring-blue-400/40">
            01 · 3D PHYSIQUE HUD
          </span>
          <span className="hidden sm:inline text-slate-400">Interactive anterior &amp; posterior anatomy scanner</span>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${activeStyle.badge}`}>
          {selectedMuscle}: {activeStyle.label}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Redesigned Dual Front + Back Sculpted 3D Anatomical Muscle Diagram */}
        <MuscleDiagram3D
          recovery={recovery}
          volume={volume}
          selectedMuscle={selectedMuscle}
          onSelectMuscle={setSelectedMuscle}
        />

        {/* Ceramic White Telemetry Tiles + Physique Check-in Today */}
        <div className="flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricTile icon={<Scale size={14} />} label="Weight" value={formatWeight(profile.weightKg, profile.weightUnit, 1)} sub={`Age ${profile.age} · ${profile.sex}`} />
            <MetricTile icon={<Activity size={14} />} label="Height / BMI" value={formatHeight(profile.heightCm, profile.heightUnit)} sub={b ? `BMI ${b.toFixed(1)} · ${bmiCategory(b)}` : '—'} />
            <MetricTile
              icon={<Sparkles size={14} />}
              label="Body Fat / Lean"
              value={profile.bodyFatPct != null ? `${profile.bodyFatPct}%` : 'Est. —'}
              sub={leanMassKg ? `Lean ${formatWeight(leanMassKg, profile.weightUnit, 1)}` : 'Upload check-in'}
            />
            <MetricTile
              icon={<Flame size={14} />}
              label={`${selectedMuscle} Sets`}
              value={`${activeVol} / ${activeLandmark.mav}`}
              sub={`MEV ${activeLandmark.mev} · MRV ${activeLandmark.mrv}`}
            />
          </div>

          <div className="rounded-xl border border-white/10 bg-[#050811] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-white">{selectedMuscle} Weekly Stimulus</span>
              <span className="text-slate-400">
                {activeVol} sets · {recovery[selectedMuscle]?.days != null ? `${recovery[selectedMuscle].days}d ago` : 'Ready to train'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800 p-0.5">
              <div
                className="animate-grow-bar h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400 shadow-[0_0_12px_rgba(59,130,246,0.65)] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((activeVol / activeLandmark.mrv) * 100))}%` }}
              />
            </div>
          </div>

          {/* Physique Check-In Today Gallery */}
          <div className="rounded-xl border border-blue-500/25 bg-white/[0.04] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Camera size={14} className="text-blue-400" />
                <span>Physique Check-In Today</span>
                <span className="rounded-full bg-blue-600/30 px-2 py-0.5 font-mono text-[10px] text-blue-200">
                  {todaysPhysiquePhotos.length}
                </span>
              </div>
              <button type="button" onClick={onOpenCoach} className="text-[11px] font-bold text-blue-300 hover:text-white">
                + Upload Check-In
              </button>
            </div>
            {todaysPhysiquePhotos.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                No physique photo uploaded today yet. Upload one in <button type="button" onClick={onOpenCoach} className="font-semibold text-blue-300 underline">Physique &amp; Coach</button> to display it here.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {todaysPhysiquePhotos.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#050811] p-2">
                    <img
                      src={p.dataUrl}
                      alt={p.note || 'Today physique check-in'}
                      className="h-14 w-14 shrink-0 rounded-lg border border-blue-500/30 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                        <span className="truncate">{p.note || 'Today Check-In'}</span>
                        {p.analysis?.bodyFatEstimate != null && (
                          <span className="shrink-0 rounded-full bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                            ~{p.analysis.bodyFatEstimate}% BF
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                        {p.analysis?.summary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={submitWeight} className="flex flex-wrap items-end gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="min-w-[110px] flex-1">
              <label className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Log Weight ({profile.weightUnit === 'lb' ? 'lbs' : 'kg'})
              </label>
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="input py-1.5 text-xs"
              />
            </div>
            <div className="min-w-[95px] flex-1">
              <label className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Body Fat %
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="Optional"
                value={bfInput}
                onChange={(e) => setBfInput(e.target.value)}
                className="input py-1.5 text-xs"
              />
            </div>
            <button type="submit" className="btn-accent py-2 text-xs">
              Update check-in
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-slate-200/90 border-b-4 border-b-slate-300 bg-white p-3 text-slate-950 shadow-md transition-transform duration-150 hover:-translate-y-0.5">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
        <span className="text-blue-600">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="font-display text-base font-bold tracking-tight text-slate-950">{value}</div>
      <div className="truncate text-[11px] font-medium text-slate-500">{sub}</div>
    </div>
  );
}
