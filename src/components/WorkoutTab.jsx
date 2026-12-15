import { useEffect, useState } from 'react';
import { EXERCISES, EXERCISE_BY_ID } from '../data/exercises.js';
import { suggestTarget, isPR, e1RM } from '../engine/index.js';
import { formatWeight, kgToLb, lbToKg } from '../lib/units.js';
import { uid } from '../data/repo.js';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Info,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sliders,
  Timer,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';

const PROGRAMS = [
  // Strength & Splits
  {
    id: 'push', name: 'Push Day', category: 'strength',
    durationMin: 45, workSec: 0, restSec: 120, rounds: 3,
    badge: '45 min · 120s rest',
    desc: 'Chest, shoulders & triceps progressive overload.',
    exercises: ['bench', 'ohp', 'incline-dumbbell-press', 'lateral-raise', 'pushdown', 'overhead-tricep-ext'],
  },
  {
    id: 'pull', name: 'Pull Day', category: 'strength',
    durationMin: 45, workSec: 0, restSec: 120, rounds: 3,
    badge: '45 min · 120s rest',
    desc: 'Lats, mid-back thickness, rear delts & biceps.',
    exercises: ['pullup', 'row', 'lat-pulldown', 'face-pull', 'curl', 'hammer-curl'],
  },
  {
    id: 'legs', name: 'Legs & Glutes', category: 'strength',
    durationMin: 50, workSec: 0, restSec: 150, rounds: 3,
    badge: '50 min · 150s rest',
    desc: 'Quads, hamstrings, glutes & standing calves.',
    exercises: ['squat', 'rdl', 'hip-thrust', 'leg-press', 'leg-curl', 'standing-calf-raise'],
  },
  {
    id: 'upper', name: 'Upper Body Power', category: 'strength',
    durationMin: 45, workSec: 0, restSec: 120, rounds: 3,
    badge: '45 min · 120s rest',
    desc: 'Balanced chest, back, shoulders & arms split.',
    exercises: ['bench', 'row', 'ohp', 'lat-pulldown', 'curl', 'pushdown'],
  },
  {
    id: 'fullbody', name: 'Full Body Athletic', category: 'strength',
    durationMin: 40, workSec: 0, restSec: 90, rounds: 3,
    badge: '40 min · 90s rest',
    desc: 'High-efficiency compound lifts plus core.',
    exercises: ['squat', 'bench', 'row', 'lateral-raise', 'hanging-leg-raise'],
  },

  // Custom Abs & Core Workouts
  {
    id: 'abs-sculpt', name: 'Custom Abs Sculpt', category: 'abs',
    durationMin: 12, workSec: 40, restSec: 20, rounds: 3,
    badge: '12 min · 40s / 20s',
    desc: 'Lower abs, upper rectus, anti-extension & obliques.',
    exercises: ['hanging-leg-raise', 'cable-crunch', 'ab-wheel', 'russian-twist'],
  },
  {
    id: 'abs-sixpack', name: '6-Pack Weighted Core', category: 'abs',
    durationMin: 15, workSec: 45, restSec: 15, rounds: 3,
    badge: '15 min · 45s / 15s',
    desc: 'Loadable hypertrophy crunches + isometric plank.',
    exercises: ['cable-crunch', 'hanging-leg-raise', 'ab-wheel', 'plank-hold', 'bicycle-crunch'],
  },
  {
    id: 'abs-express', name: 'Express Abs & Obliques', category: 'abs',
    durationMin: 10, workSec: 35, restSec: 15, rounds: 3,
    badge: '10 min · 35s / 15s',
    desc: 'Fast-paced 10-minute finisher targeting lower abs & waist.',
    exercises: ['hanging-leg-raise', 'russian-twist', 'bicycle-crunch', 'mountain-climbers'],
  },

  // Fat Loss & HIIT Interval Workouts
  {
    id: 'fatloss-hiit', name: 'HIIT Fat-Loss Circuit', category: 'fatloss',
    durationMin: 15, workSec: 40, restSec: 20, rounds: 3,
    badge: '15 min · 40s / 20s',
    desc: 'High-output metabolic circuit for max calorie burn (~185 kcal).',
    exercises: ['hiit-burpees', 'kettlebell-swing', 'mountain-climbers', 'jump-squat', 'dumbbell-thrusters'],
  },
  {
    id: 'fatloss-tabata', name: 'Tabata Calorie Torcher', category: 'fatloss',
    durationMin: 12, workSec: 20, restSec: 10, rounds: 4,
    badge: '12 min · 20s / 10s',
    desc: 'Classic intense 20/10 sprint intervals across 4 rounds.',
    exercises: ['high-knees', 'hiit-burpees', 'jump-squat', 'mountain-climbers', 'jumping-jacks'],
  },
  {
    id: 'fatloss-shred', name: 'Metabolic Shred & Core', category: 'fatloss',
    durationMin: 20, workSec: 45, restSec: 15, rounds: 4,
    badge: '20 min · 45s / 15s',
    desc: 'Full-body conditioning paired with direct ab finishers (~230 kcal).',
    exercises: ['dumbbell-thrusters', 'kettlebell-swing', 'hiit-burpees', 'bicycle-crunch', 'plank-hold'],
  },
  {
    id: 'fatloss-steady', name: 'Low-Impact Fat Burn', category: 'fatloss',
    durationMin: 22, workSec: 45, restSec: 20, rounds: 4,
    badge: '22 min · 45s / 20s',
    desc: 'Joint-friendly conditioning without jumping impact.',
    exercises: ['kettlebell-swing', 'jumping-jacks', 'cable-crunch', 'plank-hold', 'seated-cable-row'],
  },
];

const PROGRAM_TABS = [
  ['all', 'All Workouts'],
  ['strength', 'Strength & Splits'],
  ['abs', 'Abs & Core'],
  ['fatloss', 'Fat Loss & HIIT'],
  ['custom', 'Custom Interval Builder'],
];

const EX_FILTERS = [
  ['all', 'All Exercises'],
  ['abs', 'Abs & Core'],
  ['fatloss', 'Fat Loss / HIIT'],
  ['strength', 'Compounds'],
  ['hypertrophy', 'Hypertrophy'],
];

function playBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    /* ignore audio context restrictions */
  }
}

export default function WorkoutTab({
  profile,
  workouts,
  restSecondsDefault = 150,
  initialDraftTitle,
  initialExerciseIds,
  onClearInitialDraft,
  onSaveWorkout,
  onDeleteWorkout,
}) {
  const wUnit = profile.weightUnit || 'kg';
  const [progFilter, setProgFilter] = useState('all');
  const [draft, setDraft] = useState(null);
  const [exFilter, setExFilter] = useState('all');
  const [addExId, setAddExId] = useState(EXERCISES[0].id);
  const [openCues, setOpenCues] = useState({});

  // Custom Interval Builder state
  const [customTitle, setCustomTitle] = useState('Custom Abs & Fat-Loss Mix');
  const [customWorkSec, setCustomWorkSec] = useState(40);
  const [customRestSec, setCustomRestSec] = useState(20);
  const [customRounds, setCustomRounds] = useState(3);
  const [customSelectedIds, setCustomSelectedIds] = useState([
    'hanging-leg-raise',
    'hiit-burpees',
    'cable-crunch',
    'kettlebell-swing',
  ]);

  // Live Work / Rest Interval Timer
  const [phase, setPhase] = useState('rest'); // 'work' | 'rest'
  const [workConfigSec, setWorkConfigSec] = useState(40);
  const [restConfigSec, setRestConfigSec] = useState(restSecondsDefault);
  const [currentRound, setCurrentRound] = useState(1);
  const [totalRounds, setTotalRounds] = useState(3);
  const [intervalMode, setIntervalMode] = useState(false);
  const [timerSec, setTimerSec] = useState(restSecondsDefault);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerSec((s) => {
        if (s > 1) return s - 1;
        playBeep();
        if (intervalMode && workConfigSec > 0) {
          if (phase === 'work') {
            setPhase('rest');
            return restConfigSec || 20;
          }
          setPhase('work');
          setCurrentRound((r) => (r < totalRounds ? r + 1 : 1));
          return workConfigSec;
        }
        setTimerRunning(false);
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, intervalMode, phase, workConfigSec, restConfigSec, totalRounds]);

  useEffect(() => {
    if ((initialDraftTitle || initialExerciseIds?.length) && !draft) {
      const matched = PROGRAMS.find((p) => p.name.toLowerCase().includes(String(initialDraftTitle || '').toLowerCase()));
      if (matched && !initialExerciseIds?.length) {
        startProgram(matched);
      } else {
        startCustomSession({
          title: initialDraftTitle || 'Coach Suggested Session',
          ids: initialExerciseIds?.length ? initialExerciseIds : PROGRAMS[0].exercises,
          workSec: 0,
          restSec: restSecondsDefault,
          rounds: 3,
          durationMin: 35,
        });
      }
      onClearInitialDraft?.();
    }
  }, [initialDraftTitle, initialExerciseIds]);

  const toDisplayWeight = (kg) => {
    if (!kg) return '';
    const v = wUnit === 'lb' ? kgToLb(kg) : kg;
    return String(Math.round(v * 2) / 2);
  };

  const fromDisplayWeight = (val) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return 0;
    return wUnit === 'lb' ? lbToKg(n) : n;
  };

  const startCustomSession = ({ title, ids, workSec = 0, restSec = restSecondsDefault, rounds = 3, durationMin }) => {
    const isInt = workSec > 0;
    setIntervalMode(isInt);
    setWorkConfigSec(workSec || 40);
    setRestConfigSec(restSec);
    setTotalRounds(rounds);
    setCurrentRound(1);
    setPhase(isInt ? 'work' : 'rest');
    setTimerSec(isInt ? workSec : restSec);
    setTimerRunning(false);

    setDraft({
      id: uid(),
      date: new Date().toISOString().slice(0, 10),
      title,
      workSec,
      restSec,
      rounds,
      durationMin: durationMin || Math.max(5, Math.round(((workSec + restSec) * ids.length * rounds) / 60)),
      exercises: ids.map((exId) => {
        const ex = EXERCISE_BY_ID[exId];
        const tgt = suggestTarget(workouts, exId);
        const isTimed = ex?.category === 'abs' || ex?.category === 'fatloss';
        const setCount = isInt ? rounds : 2;
        return {
          id: uid(),
          exerciseId: exId,
          sets: Array.from({ length: setCount }, () => ({
            id: uid(),
            weightKg: tgt.weightKg || 0,
            reps: tgt.reps,
            durationSec: workSec || ex?.defaultIntervalSec || 0,
            rpe: isTimed ? 8 : 8,
            isWarmup: false,
            completed: false,
          })),
        };
      }),
    });
  };

  const startProgram = (prog) => {
    startCustomSession({
      title: prog.name,
      ids: prog.exercises,
      workSec: prog.workSec,
      restSec: prog.restSec,
      rounds: prog.rounds,
      durationMin: prog.durationMin,
    });
  };

  const toggleCustomExercise = (id) => {
    setCustomSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addExerciseToDraft = () => {
    if (!draft) return;
    const ex = EXERCISE_BY_ID[addExId];
    const tgt = suggestTarget(workouts, addExId);
    setDraft((d) => ({
      ...d,
      exercises: [
        ...d.exercises,
        {
          id: uid(),
          exerciseId: addExId,
          sets: [{
            id: uid(),
            weightKg: tgt.weightKg || 0,
            reps: tgt.reps,
            durationSec: draft.workSec || ex?.defaultIntervalSec || 0,
            rpe: 8,
            isWarmup: false,
            completed: false,
          }],
        },
      ],
    }));
  };

  const addSet = (weId) => {
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((we) => {
        if (we.id !== weId) return we;
        const last = we.sets[we.sets.length - 1] || { weightKg: 0, reps: 10, durationSec: d.workSec || 0, rpe: 8 };
        return {
          ...we,
          sets: [...we.sets, { id: uid(), weightKg: last.weightKg, reps: last.reps, durationSec: last.durationSec || 0, rpe: last.rpe, isWarmup: false, completed: false }],
        };
      }),
    }));
  };

  const updateSet = (weId, setId, patch) => {
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((we) =>
        we.id !== weId
          ? we
          : {
              ...we,
              sets: we.sets.map((s) => (s.id !== setId ? s : { ...s, ...patch })),
            }
      ),
    }));
  };

  const toggleSetComplete = (weId, setId) => {
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((we) => {
        if (we.id !== weId) return we;
        return {
          ...we,
          sets: we.sets.map((s) => {
            if (s.id !== setId) return s;
            const nextDone = !s.completed;
            if (nextDone) {
              setPhase('rest');
              setTimerSec(restConfigSec || restSecondsDefault);
              setTimerRunning(true);
            }
            return { ...s, completed: nextDone };
          }),
        };
      }),
    }));
  };

  const removeSet = (weId, setId) => {
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((we) =>
        we.id !== weId ? we : { ...we, sets: we.sets.filter((s) => s.id !== setId) }
      ),
    }));
  };

  const removeExercise = (weId) => {
    setDraft((d) => ({ ...d, exercises: d.exercises.filter((we) => we.id !== weId) }));
  };

  const finishWorkout = () => {
    if (!draft) return;
    const cleaned = {
      ...draft,
      exercises: draft.exercises
        .map((we) => ({ ...we, sets: we.sets.filter((s) => s.completed || s.reps > 0 || s.durationSec > 0) }))
        .filter((we) => we.sets.length > 0),
    };
    if (!cleaned.exercises.length) return;
    onSaveWorkout(cleaned);
    setDraft(null);
    setTimerRunning(false);
  };

  const mm = String(Math.floor(timerSec / 60)).padStart(2, '0');
  const ss = String(timerSec % 60).padStart(2, '0');

  const visiblePrograms = progFilter === 'all'
    ? PROGRAMS
    : PROGRAMS.filter((p) => p.category === progFilter);

  const filteredExercises = exFilter === 'all'
    ? EXERCISES
    : EXERCISES.filter((e) => e.category === exFilter);

  const customEstimatedMin = Math.max(
    4,
    Math.round(((customWorkSec + customRestSec) * Math.max(1, customSelectedIds.length) * customRounds) / 60)
  );

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Obsidian Black 3D Header & Live Work/Rest Interval Timer */}
      <div className="surface-3d-dark p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded-full bg-blue-600/25 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-300 ring-1 ring-inset ring-blue-400/40">
              TRAINING &amp; INTERVAL STUDIO · {wUnit.toUpperCase()}
            </span>
            <h2 className="font-display mt-1.5 text-xl font-bold tracking-tight text-white">
              {draft ? draft.title : 'Strength, Abs & Fat-Loss Workouts'}
            </h2>
            <p className="text-xs text-slate-400">
              {draft
                ? `${draft.durationMin ? `~${draft.durationMin} min · ` : ''}${intervalMode ? `${workConfigSec}s Work / ${restConfigSec}s Rest · Round ${currentRound}/${totalRounds}` : `${restConfigSec}s rest timer · Double progression`}`
                : 'Choose strength splits, custom abs routines, fat-loss HIIT circuits, or build your own timed intervals.'}
            </p>
          </div>

          {/* 3D Interactive Work / Rest Interval Timer Widget */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#050811] px-3.5 py-2 shadow-inner">
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                phase === 'work' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {intervalMode ? (phase === 'work' ? `WORK · R${currentRound}` : `REST · R${currentRound}`) : 'REST'}
            </span>
            <Timer size={15} className={timerRunning ? 'animate-pulse text-blue-400' : 'text-slate-400'} />
            <span className="font-mono text-base font-bold tracking-tight text-white">{mm}:{ss}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="btn-accent px-2.5 py-1.5 text-[11px]"
              aria-label="Toggle interval timer"
            >
              {timerRunning ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSec(intervalMode && phase === 'work' ? workConfigSec : restConfigSec);
              }}
              className="btn px-2.5 py-1.5 text-[11px]"
              aria-label="Reset interval timer"
            >
              <RotateCcw size={12} />
            </button>
            {/* Quick interval presets */}
            <div className="hidden items-center gap-1 border-l border-white/10 pl-2 sm:flex">
              {[
                { lbl: '40/20', w: 40, r: 20, int: true },
                { lbl: '30/15', w: 30, r: 15, int: true },
                { lbl: '2m Rest', w: 0, r: 120, int: false },
              ].map((preset) => (
                <button
                  key={preset.lbl}
                  type="button"
                  onClick={() => {
                    setIntervalMode(preset.int);
                    setWorkConfigSec(preset.w || 40);
                    setRestConfigSec(preset.r);
                    setPhase(preset.int ? 'work' : 'rest');
                    setTimerSec(preset.int ? preset.w : preset.r);
                    setTimerRunning(false);
                  }}
                  className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:bg-blue-600 hover:text-white"
                >
                  {preset.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Program Launcher */}
        {!draft && (
          <div className="mt-5 space-y-4">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {PROGRAM_TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setProgFilter(id)}
                  className={`pill-tab text-xs ${progFilter === id ? 'pill-tab-active' : 'pill-tab-idle'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {progFilter === 'custom' ? (
              /* Custom Abs, Fat-Loss & Interval Workout Builder */
              <div className="rounded-2xl border border-blue-500/25 bg-[#050811] p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Sliders size={16} className="text-blue-400" />
                    <span>Build Custom Timed / Interval Workout</span>
                  </div>
                  <span className="rounded-full bg-blue-600/25 px-3 py-1 font-mono text-[11px] font-bold text-blue-300">
                    Est. {customEstimatedMin} min · {customSelectedIds.length} exercises
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Workout Name
                    </label>
                    <input
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="input py-2 text-xs"
                      placeholder="e.g. Morning Abs & HIIT Burn"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Work Interval (sec)
                    </label>
                    <select
                      value={customWorkSec}
                      onChange={(e) => setCustomWorkSec(Number(e.target.value))}
                      className="input py-2 text-xs"
                    >
                      {[20, 30, 40, 45, 50, 60].map((s) => (
                        <option key={s} value={s}>{s}s Work</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Rest Interval (sec)
                    </label>
                    <select
                      value={customRestSec}
                      onChange={(e) => setCustomRestSec(Number(e.target.value))}
                      className="input py-2 text-xs"
                    >
                      {[10, 15, 20, 30, 45, 60, 90].map((s) => (
                        <option key={s} value={s}>{s}s Rest</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-400">Rounds:</span>
                    {[1, 2, 3, 4, 5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setCustomRounds(r)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          customRounds === r ? 'bg-blue-600 text-white' : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {r}×
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {EX_FILTERS.map(([k, l]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setExFilter(k)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          exFilter === k ? 'bg-white text-slate-950' : 'bg-white/[0.06] text-slate-400 hover:text-white'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid max-h-52 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredExercises.map((ex) => {
                    const picked = customSelectedIds.includes(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => toggleCustomExercise(ex.id)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                          picked
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate font-semibold">{ex.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {ex.primaryMuscles.join(', ')} · {ex.category}
                          </div>
                        </div>
                        {picked && <Check size={14} className="shrink-0 text-blue-400" />}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!customSelectedIds.length}
                  onClick={() =>
                    startCustomSession({
                      title: customTitle.trim() || 'Custom Interval Session',
                      ids: customSelectedIds,
                      workSec: customWorkSec,
                      restSec: customRestSec,
                      rounds: customRounds,
                      durationMin: customEstimatedMin,
                    })
                  }
                  className="btn-accent mt-4 w-full py-2.5 text-xs"
                >
                  <Zap size={14} />
                  <span>Start {customEstimatedMin}-Min Custom Workout ({customWorkSec}s / {customRestSec}s)</span>
                </button>
              </div>
            ) : (
              /* Preset Cards Grid across Strength, Abs, and Fat-Loss */
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visiblePrograms.map((prog) => {
                  const Icon = prog.category === 'abs' ? Shield : prog.category === 'fatloss' ? Flame : Dumbbell;
                  return (
                    <button
                      key={prog.id}
                      type="button"
                      onClick={() => startProgram(prog)}
                      className="btn group flex-col items-start gap-1.5 rounded-2xl p-4 text-left"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          <Icon size={12} />
                          <span className="uppercase">{prog.category}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-slate-600">
                          <Clock size={11} className="text-blue-600" />
                          {prog.badge}
                        </span>
                      </div>
                      <span className="font-display mt-1 text-sm font-bold text-slate-950 group-hover:text-blue-700">
                        {prog.name}
                      </span>
                      <span className="text-[11px] font-medium leading-snug text-slate-500">
                        {prog.desc}
                      </span>
                      <span className="mt-1 font-mono text-[10px] text-slate-400">
                        {prog.exercises.length} exercises · {prog.rounds} rounds
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Workout Builder */}
      {draft && (
        <div className="space-y-4">
          <div className="surface-3d flex flex-wrap items-center gap-3 p-4">
            <input
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              className="input min-w-[160px] flex-1"
              placeholder="Workout title"
            />
            <input
              type="date"
              value={draft.date}
              onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
              className="input w-40"
            />
            <button type="button" onClick={() => setDraft(null)} className="btn">
              Discard
            </button>
            <button type="button" onClick={finishWorkout} className="btn-accent">
              <Check size={14} />
              <span>Save Session</span>
            </button>
          </div>

          {draft.exercises.map((we) => {
            const ex = EXERCISE_BY_ID[we.exerciseId];
            if (!ex) return null;
            const tgt = suggestTarget(workouts, we.exerciseId);
            const expanded = !!openCues[we.id];
            const isTimedEx = ex.category === 'abs' || ex.category === 'fatloss';

            return (
              <div key={we.id} className="surface-3d p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-950">{ex.name}</h3>
                      <span className="rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                        {ex.primaryMuscles.join(', ')}
                      </span>
                      {ex.category && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                          {ex.category}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-blue-700">
                      {isTimedEx
                        ? `Suggested interval: ${draft.workSec || ex.defaultIntervalSec || 40}s work / ${draft.restSec || 20}s rest (${ex.repRange[0]}–${ex.repRange[1]} reps)`
                        : `Next target: ${tgt.weightKg > 0 ? formatWeight(tgt.weightKg, wUnit, 1) : 'Find working weight'} × ${tgt.reps} reps — `}
                      {!isTimedEx && <span className="font-normal text-slate-500">{tgt.reason}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const w = draft.workSec || ex.defaultIntervalSec || 40;
                        setIntervalMode(true);
                        setWorkConfigSec(w);
                        setPhase('work');
                        setTimerSec(w);
                        setTimerRunning(true);
                      }}
                      className="btn px-2.5 py-1.5 text-[11px]"
                      title="Start interval timer for this exercise"
                    >
                      <Timer size={12} className="text-blue-600" />
                      <span>Start {draft.workSec || ex.defaultIntervalSec || 40}s</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenCues((o) => ({ ...o, [we.id]: !expanded }))}
                      className="btn px-2.5 py-1.5 text-[11px]"
                    >
                      <Info size={12} className="text-blue-600" />
                      <span>Cues</span>
                      {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExercise(we.id)}
                      className="btn px-2.5 py-1.5 text-[11px] text-slate-500 hover:text-red-600"
                      aria-label="Remove exercise"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <p className="mb-1.5 font-medium text-slate-600">{ex.biomechanics}</p>
                    <ul className="list-disc space-y-0.5 pl-4 text-slate-700">
                      {ex.cues.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="grid grid-cols-[44px_1fr_70px_70px_auto] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span>Set</span>
                    <span>Weight ({wUnit})</span>
                    <span>{isTimedEx ? 'Sec' : 'Reps'}</span>
                    <span>RPE</span>
                    <span className="text-right">Done</span>
                  </div>
                  {we.sets.map((s, idx) => {
                    const pr = s.completed && !s.isWarmup && isPR(workouts, we.exerciseId, s);
                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-[44px_1fr_70px_70px_auto] items-center gap-2 rounded-xl border px-2 py-1.5 transition-all ${
                          s.completed ? 'border-blue-500 bg-blue-50/70' : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateSet(we.id, s.id, { isWarmup: !s.isWarmup })}
                          title="Toggle warm-up set"
                          className={`rounded-lg py-1 text-center font-mono text-xs font-bold ${
                            s.isWarmup ? 'bg-amber-100 text-amber-800' : 'bg-slate-200/80 text-slate-800'
                          }`}
                        >
                          {s.isWarmup ? 'W' : idx + 1}
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          defaultValue={toDisplayWeight(s.weightKg)}
                          onBlur={(e) => updateSet(we.id, s.id, { weightKg: fromDisplayWeight(e.target.value) })}
                          placeholder={ex.equipment === 'bodyweight' ? 'BW (0)' : wUnit}
                          className="input py-1.5 text-xs"
                        />
                        {isTimedEx ? (
                          <input
                            type="number"
                            value={s.durationSec || 40}
                            onChange={(e) => updateSet(we.id, s.id, { durationSec: Math.max(0, Number(e.target.value)) })}
                            className="input py-1.5 text-xs"
                          />
                        ) : (
                          <input
                            type="number"
                            value={s.reps}
                            onChange={(e) => updateSet(we.id, s.id, { reps: Math.max(0, Number(e.target.value)) })}
                            className="input py-1.5 text-xs"
                          />
                        )}
                        <input
                          type="number"
                          step="0.5"
                          min="5"
                          max="10"
                          value={s.rpe ?? 8}
                          onChange={(e) => updateSet(we.id, s.id, { rpe: Math.min(10, Math.max(5, Number(e.target.value))) })}
                          className="input py-1.5 text-xs"
                        />
                        <div className="flex items-center justify-end gap-1">
                          {pr && (
                            <span title="New e1RM PR!" className="inline-flex items-center gap-0.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              <Trophy size={10} /> PR
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleSetComplete(we.id, s.id)}
                            className={s.completed ? 'btn-accent px-2.5 py-1.5 text-[11px]' : 'btn px-2.5 py-1.5 text-[11px]'}
                            aria-label="Complete set"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSet(we.id, s.id)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            aria-label="Delete set"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button type="button" onClick={() => addSet(we.id)} className="btn mt-3 w-full py-2 text-xs">
                  <Plus size={13} className="text-blue-600" />
                  <span>Add set</span>
                </button>
              </div>
            );
          })}

          <div className="surface-3d space-y-2.5 p-4">
            <div className="flex flex-wrap gap-1.5">
              {EX_FILTERS.map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setExFilter(k);
                    const firstMatch = k === 'all' ? EXERCISES[0] : EXERCISES.find((e) => e.category === k);
                    if (firstMatch) setAddExId(firstMatch.id);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    exFilter === k ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={addExId}
                onChange={(e) => setAddExId(e.target.value)}
                className="input min-w-[200px] flex-1"
              >
                {filteredExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.primaryMuscles.join(', ')} · {ex.category})
                  </option>
                ))}
              </select>
              <button type="button" onClick={addExerciseToDraft} className="btn-black">
                <Plus size={14} className="text-blue-400" />
                <span>Add Exercise</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session History */}
      <div className="surface-3d p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-bold tracking-tight text-slate-950">Recent Sessions</h3>
          <span className="text-xs font-medium text-slate-500">{workouts.length} logged</span>
        </div>
        {workouts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
            No sessions logged yet. Choose a strength split, abs routine, fat-loss HIIT circuit, or custom builder above!
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {[...workouts].reverse().map((w) => {
              const totalSets = w.exercises.reduce((acc, we) => acc + we.sets.filter((s) => s.completed && !s.isWarmup).length, 0);
              const bestSet = w.exercises
                .flatMap((we) => we.sets.map((s) => ({ ...s, name: EXERCISE_BY_ID[we.exerciseId]?.name })))
                .sort((a, b) => e1RM(b.weightKg, b.reps) - e1RM(a.weightKg, a.reps))[0];
              return (
                <div key={w.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-blue-400">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs text-slate-500">{w.date}</div>
                      <div className="text-sm font-bold text-slate-950">{w.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(w.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                      aria-label="Delete workout"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="rounded-full bg-white px-2 py-0.5 font-medium ring-1 ring-slate-200">{w.exercises.length} exercises</span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-medium ring-1 ring-slate-200">{totalSets} hard sets</span>
                    {w.durationMin && (
                      <span className="rounded-full bg-white px-2 py-0.5 font-medium ring-1 ring-slate-200">{w.durationMin} min</span>
                    )}
                    {bestSet && bestSet.weightKg > 0 && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 font-semibold text-white">
                        Top: {bestSet.name} {formatWeight(bestSet.weightKg, wUnit, 1)} × {bestSet.reps}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
