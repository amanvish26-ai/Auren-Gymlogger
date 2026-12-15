import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from 'recharts';
import { MUSCLES, LANDMARKS } from '../data/landmarks.js';
import { EXERCISES } from '../data/exercises.js';
import { bestE1RM, suggestTarget, volumeStatus } from '../engine/index.js';
import { formatWeight, kgToLb } from '../lib/units.js';
import Physique3DCard from './Physique3DCard.jsx';
import { ArrowRight, Dumbbell, Flame, Lightbulb, Plus, Sparkles, Trash2, TrendingUp, Utensils } from 'lucide-react';

const MUSCLE_SHORT = {
  Chest: 'Chest',
  Back: 'Back',
  Quads: 'Quads',
  Hamstrings: 'Hams',
  Glutes: 'Glutes',
  Shoulders: 'Delts',
  Biceps: 'Biceps',
  Triceps: 'Triceps',
  Calves: 'Calves',
  Core: 'Core',
};

const GOAL_TIPS = {
  fatloss: 'Maintain compound tension (6–10 reps @ RPE 7–8) and hit protein targets daily while keeping a ~450 kcal deficit.',
  recomp: 'Focus on progressive overload on compounds + side delts/lats volume while eating near maintenance with high protein.',
  muscle: 'Drive weekly sets toward MAV across priority muscles and aim for +0.25–0.5% bodyweight gain per week.',
  strength: 'Prioritize barbell compounds at RPE 7–8.5 with 2–3 min rest intervals and steady double progression.',
};

export default function OverviewTab({
  profile,
  state,
  volume,
  recovery,
  onLogWeight,
  onAddMeal,
  onDeleteMeal,
  onStartQuickWorkout,
  onStartSuggestedWorkout,
  onOpenCoach,
}) {
  const [mealName, setMealName] = useState('');
  const [mealKcal, setMealKcal] = useState('');
  const [mealProtein, setMealProtein] = useState('');

  const wUnit = profile.weightUnit || 'kg';
  const todayISO = new Date().toISOString().slice(0, 10);
  const todaysMeals = (state.meals || []).filter((m) => m.date === todayISO);
  const todaysPhysiquePhotos = (state.photos || []).filter((p) => p.kind === 'physique' && p.date === todayISO);

  const consumed = todaysMeals.reduce(
    (acc, m) => ({
      kcal: acc.kcal + (m.kcal || 0),
      proteinG: acc.proteinG + (m.proteinG || 0),
      carbsG: acc.carbsG + (m.carbsG || 0),
      fatG: acc.fatG + (m.fatG || 0),
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const priorityMuscles = MUSCLES.filter((m) => {
    const st = recovery[m]?.state;
    return volumeStatus(m, volume[m] || 0) === 'under' && st !== 'fatigued';
  }).slice(0, 3);

  const fallbackMuscles = priorityMuscles.length ? priorityMuscles : ['Chest', 'Back', 'Shoulders'];
  const suggestedExercises = [];
  for (const m of fallbackMuscles) {
    const match = EXERCISES.find((ex) => ex.primaryMuscles.includes(m) && !suggestedExercises.some((s) => s.id === ex.id));
    if (match) suggestedExercises.push(match);
  }
  while (suggestedExercises.length < 4) {
    const extra = EXERCISES.find((ex) => !suggestedExercises.some((s) => s.id === ex.id));
    if (!extra) break;
    suggestedExercises.push(extra);
  }

  const volData = MUSCLES.map((m) => ({
    muscle: MUSCLE_SHORT[m] || m,
    full: m,
    sets: volume[m] || 0,
    mav: LANDMARKS[m].mav,
    status: volumeStatus(m, volume[m] || 0),
  }));

  const weightChartData = (state.weightLogs || [])
    .slice(-14)
    .map((entry) => ({
      date: entry.date.slice(5),
      weight: Number((wUnit === 'lb' ? kgToLb(entry.weightKg) : entry.weightKg).toFixed(1)),
      bf: entry.bodyFatPct,
    }));

  const topLifts = EXERCISES.slice(0, 6)
    .map((ex) => ({
      id: ex.id,
      name: ex.name,
      e1rm: bestE1RM(state.workouts || [], ex.id),
    }))
    .filter((x) => x.e1rm > 0)
    .sort((a, b) => b.e1rm - a.e1rm)
    .slice(0, 4);

  const submitMeal = (e) => {
    e.preventDefault();
    const k = Number(mealKcal);
    const p = Number(mealProtein || 0);
    if (!mealName.trim() || !Number.isFinite(k) || k <= 0) return;
    onAddMeal({
      name: mealName.trim(),
      kcal: Math.round(k),
      proteinG: Math.round(p),
      carbsG: Math.round((k * 0.45) / 4),
      fatG: Math.round((k * 0.25) / 9),
    });
    setMealName('');
    setMealKcal('');
    setMealProtein('');
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* 01 · Obsidian 3D Physique Telemetry Stage + Check-in Today */}
      <Physique3DCard
        profile={profile}
        recovery={recovery}
        volume={volume}
        todaysPhysiquePhotos={todaysPhysiquePhotos}
        onLogWeight={onLogWeight}
        onOpenCoach={onOpenCoach}
      />

      {/* 02 · White Ceramic 3D Smart Coach Suggestions */}
      <div className="surface-3d tilt-3d p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
              02 · SMART SUGGESTIONS
            </span>
            <span className="font-medium text-slate-600">Auto-generated from your recovery, volume &amp; {profile.goal} goal</span>
          </div>
          <button
            type="button"
            onClick={() => onStartSuggestedWorkout(suggestedExercises.map((e) => e.id))}
            className="btn-accent py-2 text-xs"
          >
            <Lightbulb size={14} />
            <span>Launch Suggested Session</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {suggestedExercises.map((ex) => {
              const tgt = suggestTarget(state.workouts || [], ex.id);
              return (
                <div key={ex.id} className="rounded-xl border border-slate-200 border-b-2 bg-slate-50/70 p-3 transition-colors hover:border-blue-400 hover:bg-blue-50/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{ex.name}</span>
                    <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {ex.primaryMuscles[0]}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] font-semibold text-blue-700">
                    {tgt.weightKg > 0 ? formatWeight(tgt.weightKg, wUnit, 1) : `Target ${ex.repRange[0]}–${ex.repRange[1]} reps`} × {tgt.reps}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{tgt.reason}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4 text-white shadow-md">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-blue-400">
                <Sparkles size={14} />
                <span>Physique &amp; Nutrition Strategy</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {GOAL_TIPS[profile.goal] || GOAL_TIPS.recomp}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onStartQuickWorkout('Push')} className="btn py-2 text-[11px]">
                <Dumbbell size={13} className="text-blue-600" />
                <span>Push Split</span>
              </button>
              <button type="button" onClick={() => onStartQuickWorkout('Custom Abs')} className="btn py-2 text-[11px]">
                <Plus size={13} className="text-blue-600" />
                <span>Abs (12 min)</span>
              </button>
              <button type="button" onClick={() => onStartQuickWorkout('HIIT Fat-Loss')} className="btn py-2 text-[11px]">
                <Flame size={13} className="text-blue-600" />
                <span>Fat Loss HIIT</span>
              </button>
              <button type="button" onClick={onOpenCoach} className="btn-accent py-2 text-[11px]">
                <Sparkles size={13} />
                <span>Ask AI Coach</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bento 3D Ceramic White Cards Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-3d tilt-3d p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              03 · WEEKLY VOLUME
            </span>
            <span className="font-medium">Hard sets vs MAV target</span>
          </div>
          <h2 className="font-display mb-1 text-lg font-bold tracking-tight text-slate-950">Muscle Stimulus Map</h2>
          <p className="mb-4 text-xs text-slate-500">
            Completed RPE ≥ 7 sets this week ({state.workouts.length} total sessions logged).
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="muscle" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090d16',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#ffffff',
                  }}
                />
                <Bar dataKey="mav" name="MAV Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="sets" name="Logged Sets" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-3d tilt-3d p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              04 · BODY &amp; STRENGTH
            </span>
            <span className="font-medium">Units in {wUnit === 'lb' ? 'lbs' : 'kg'}</span>
          </div>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-950">Weight &amp; e1RM Trajectory</h2>
              <p className="text-xs text-slate-500">Auto-tracked in {wUnit === 'lb' ? 'pounds (lbs)' : 'kilograms (kg)'}</p>
            </div>
            <TrendingUp size={18} className="text-blue-600" />
          </div>

          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="wtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090d16',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#ffffff',
                  }}
                />
                <Area type="monotone" dataKey="weight" name={`Weight (${wUnit})`} stroke="#2563eb" strokeWidth={2.5} fill="url(#wtGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
            {topLifts.length ? (
              topLifts.map((lift) => (
                <div key={lift.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="truncate text-[11px] font-medium text-slate-500">{lift.name}</div>
                  <div className="text-sm font-bold text-slate-950">{formatWeight(lift.e1rm, wUnit, 1)} e1RM</div>
                </div>
              ))
            ) : (
              <div className="col-span-2 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-center text-xs text-slate-500">
                Log your first workout sets in <span className="font-bold text-blue-600">Train</span> to unlock automatic e1RM &amp; PR tracking.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 05 · Daily Nutrition, Macros & Uploaded Meal Photos */}
      <div className="surface-3d tilt-3d p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              05 · DAILY NUTRITION &amp; MACROS
            </span>
            <span>Calibrated to age, height, weight &amp; {profile.goal}</span>
          </div>
          <span className="inline-flex items-center gap-1 font-bold text-blue-700">
            <Flame size={13} /> {consumed.kcal} / {state.nutrition.kcal} kcal today
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MacroBar label="Calories" val={consumed.kcal} target={state.nutrition.kcal} unit="kcal" />
          <MacroBar label="Protein" val={consumed.proteinG} target={state.nutrition.proteinG} unit="g" />
          <MacroBar label="Carbs" val={consumed.carbsG} target={state.nutrition.carbsG} unit="g" />
          <MacroBar label="Fats" val={consumed.fatG} target={state.nutrition.fatG} unit="g" />
        </div>

        {/* Today's Logged Meals & Uploaded Meal Images */}
        {todaysMeals.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Today’s Meals ({todaysMeals.length})</span>
              <button type="button" onClick={onOpenCoach} className="text-blue-600 hover:underline">
                + Scan another meal photo
              </button>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {todaysMeals.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                  {m.imageUrl ? (
                    <img src={m.imageUrl} alt={m.name} className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Utensils size={16} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-900">{m.name}</div>
                    <div className="font-mono text-[10px] font-semibold text-blue-700">
                      {m.kcal} kcal · {m.proteinG}P / {m.carbsG}C / {m.fatG}F
                    </div>
                  </div>
                  {onDeleteMeal && (
                    <button
                      type="button"
                      onClick={() => onDeleteMeal(m.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                      aria-label="Remove meal"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={submitMeal} className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
          <Utensils size={15} className="hidden text-blue-600 sm:block" />
          <input
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            placeholder="Quick meal (e.g. Chicken & rice)"
            className="input min-w-[160px] flex-[2] py-2 text-xs"
          />
          <input
            type="number"
            value={mealKcal}
            onChange={(e) => setMealKcal(e.target.value)}
            placeholder="kcal"
            className="input w-24 py-2 text-xs"
          />
          <input
            type="number"
            value={mealProtein}
            onChange={(e) => setMealProtein(e.target.value)}
            placeholder="protein (g)"
            className="input w-28 py-2 text-xs"
          />
          <button type="submit" className="btn-black py-2 text-xs">
            <Plus size={14} className="text-blue-400" />
            <span>Add meal</span>
          </button>
        </form>
      </div>
    </div>
  );
}

function MacroBar({ label, val, target, unit }) {
  const pct = Math.min(100, Math.round(((val || 0) / Math.max(1, target || 1)) * 100));
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-700">{label}</span>
        <span className="font-mono text-slate-500">
          <strong className="text-slate-950">{val}</strong> / {target} {unit}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
        <div
          className="animate-grow-bar h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
