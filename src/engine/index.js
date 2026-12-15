// Pure domain logic. No React or storage imports.
import { EXERCISE_BY_ID } from '../data/exercises.js';
import { MUSCLES, LANDMARKS } from '../data/landmarks.js';

export const e1RM = (weightKg, reps) => (reps <= 0 ? 0 : weightKg * (1 + reps / 30));

export const round = (v, step = 0.5) => Math.round(v / step) * step;

// Completed, non-warmup sets for one exercise, from a list of workouts (oldest first).
export function historyFor(workouts, exerciseId) {
  const out = [];
  for (const w of [...workouts].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const we of w.exercises) {
      if (we.exerciseId !== exerciseId) continue;
      const sets = we.sets.filter((s) => s.completed && !s.isWarmup);
      if (sets.length) out.push({ date: w.date, sets });
    }
  }
  return out;
}

// Double progression target for the next session.
export function suggestTarget(workouts, exerciseId) {
  const ex = EXERCISE_BY_ID[exerciseId];
  const [min, max] = ex.repRange;
  const inc = ex.incrementKg;
  const hist = historyFor(workouts, exerciseId);
  if (!hist.length) return { weightKg: 0, reps: min, reason: 'No history. Start conservatively and find a working weight.' };

  const last = hist[hist.length - 1].sets;
  const topWeight = Math.max(...last.map((s) => s.weightKg));
  const atTop = last.filter((s) => s.weightKg === topWeight);
  const topRpe = Math.max(...atTop.map((s) => s.rpe ?? 0));
  const minReps = Math.min(...atTop.map((s) => s.reps));
  const maxRepsAtTop = Math.max(...atTop.map((s) => s.reps));

  if (topRpe >= 9.5 && minReps < max) {
    return { weightKg: topWeight, reps: Math.min(max, maxRepsAtTop + 1), reason: 'Last top set was near failure. Hold the load and build reps.' };
  }
  if (minReps >= max && topRpe <= 8.5) {
    return { weightKg: round(topWeight + inc, 0.25), reps: min, reason: `All sets hit ${max} reps at RPE <= 8.5. Increase load.` };
  }
  return { weightKg: topWeight, reps: Math.min(max, maxRepsAtTop + 1), reason: 'Add a rep at the same load to progress within the range.' };
}

// Best e1RM for an exercise across all history.
export function bestE1RM(workouts, exerciseId) {
  let best = 0;
  for (const h of historyFor(workouts, exerciseId)) {
    for (const s of h.sets) best = Math.max(best, e1RM(s.weightKg, s.reps));
  }
  return best;
}

// Is this set a PR given prior workouts (excludes the current workout's set)?
export function isPR(priorWorkouts, exerciseId, set) {
  const v = e1RM(set.weightKg, set.reps);
  return v > 0 && v > bestE1RM(priorWorkouts, exerciseId);
}

// Weekly hard-set volume per muscle. Hard set = completed, non-warmup, RPE >= 7.
// Primary muscle = 1.0, synergist = 0.5.
export function weeklyVolume(workouts, weekStartISO) {
  const start = new Date(weekStartISO);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  const vol = Object.fromEntries(MUSCLES.map((m) => [m, 0]));
  for (const w of workouts) {
    const d = new Date(w.date);
    if (d < start || d >= end) continue;
    for (const we of w.exercises) {
      const ex = EXERCISE_BY_ID[we.exerciseId];
      if (!ex) continue;
      const hard = we.sets.filter((s) => s.completed && !s.isWarmup && (s.rpe ?? 8) >= 7).length;
      for (const m of ex.primaryMuscles) vol[m] = (vol[m] ?? 0) + hard;
      for (const m of ex.synergistMuscles) vol[m] = (vol[m] ?? 0) + hard * 0.5;
    }
  }
  return Object.fromEntries(Object.entries(vol).map(([m, v]) => [m, Math.round(v * 10) / 10]));
}

// Status flag against landmarks.
export function volumeStatus(muscle, sets) {
  const L = LANDMARKS[muscle];
  if (sets < L.mev) return 'under';
  if (sets > L.mrv) return 'over';
  if (sets > L.mav) return 'high';
  return 'productive';
}

// Recovery/fatigue proxy: rolling 7-day volume vs MRV, plus days since last trained.
export function recoveryStatus(workouts, todayISO) {
  const today = new Date(todayISO);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const lastTrained = {};
  const recent = Object.fromEntries(MUSCLES.map((m) => [m, 0]));
  for (const w of workouts) {
    const d = new Date(w.date);
    if (d > today) continue;
    for (const we of w.exercises) {
      const ex = EXERCISE_BY_ID[we.exerciseId];
      if (!ex) continue;
      const hard = we.sets.filter((s) => s.completed && !s.isWarmup).length;
      for (const m of ex.primaryMuscles) {
        if (!lastTrained[m] || d > new Date(lastTrained[m])) lastTrained[m] = w.date;
        if (d >= weekAgo) recent[m] += hard;
      }
    }
  }
  return Object.fromEntries(MUSCLES.map((m) => {
    const days = lastTrained[m] ? Math.floor((today - new Date(lastTrained[m])) / 86400000) : null;
    const load = recent[m] / LANDMARKS[m].mrv;
    const state = load > 0.9 ? 'fatigued' : days !== null && days >= 3 ? 'recovered' : days === null ? 'untrained' : 'recovering';
    return [m, { days, load: Math.round(load * 100) / 100, state }];
  }));
}
