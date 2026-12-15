import { useEffect, useMemo, useState } from 'react';
import { loadState, saveState, personalizedNutrition, uid, clearUserState } from './data/repo.js';
import { weeklyVolume, recoveryStatus } from './engine/index.js';
import { formatWeight, formatHeight } from './lib/units.js';
import OverviewTab from './components/OverviewTab.jsx';
import WorkoutTab from './components/WorkoutTab.jsx';
import PhysiqueCoachTab from './components/PhysiqueCoachTab.jsx';
import {
  Activity,
  Dumbbell,
  Download,
  LogOut,
  Pencil,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react';

function getWeekStartISO(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

const TABS = [
  ['overview', 'Overview', Activity],
  ['train', 'Train', Dumbbell],
  ['coach', 'Physique & Coach', Sparkles],
  ['settings', 'Settings', Settings],
];

export default function GymApp({ user, profile, onUpdateProfile, onEditProfile, onSignOut }) {
  const [tab, setTab] = useState('overview');
  const [state, setState] = useState(() => loadState(user.username, profile));
  const [quickWorkoutTitle, setQuickWorkoutTitle] = useState(null);
  const [quickExerciseIds, setQuickExerciseIds] = useState(null);

  useEffect(() => {
    setState(loadState(user.username, profile));
  }, [user.username]);

  useEffect(() => {
    saveState(user.username, state);
  }, [user.username, state]);

  const todayISO = new Date().toISOString().slice(0, 10);
  const weekStartISO = useMemo(() => getWeekStartISO(), []);
  const volume = useMemo(() => weeklyVolume(state.workouts, weekStartISO), [state.workouts, weekStartISO]);
  const recovery = useMemo(() => recoveryStatus(state.workouts, todayISO), [state.workouts, todayISO]);

  const handleLogWeight = (weightKg, bodyFatPct) => {
    const nextProfile = {
      ...profile,
      weightKg,
      bodyFatPct: bodyFatPct !== null ? bodyFatPct : profile.bodyFatPct,
      updatedAt: Date.now(),
    };
    onUpdateProfile(nextProfile);
    setState((s) => ({
      ...s,
      weightLogs: [
        ...(s.weightLogs || []),
        { id: uid(), date: todayISO, weightKg, bodyFatPct: bodyFatPct ?? nextProfile.bodyFatPct ?? null },
      ],
    }));
  };

  const toggleWeightUnit = () => {
    const nextUnit = profile.weightUnit === 'lb' ? 'kg' : 'lb';
    onUpdateProfile({ ...profile, weightUnit: nextUnit, updatedAt: Date.now() });
  };

  const toggleHeightUnit = () => {
    const nextUnit = profile.heightUnit === 'ft' ? 'cm' : 'ft';
    onUpdateProfile({ ...profile, heightUnit: nextUnit, updatedAt: Date.now() });
  };

  const handleAddMeal = (meal) => {
    setState((s) => ({
      ...s,
      meals: [...(s.meals || []), { id: uid(), date: todayISO, ...meal }],
    }));
  };

  const handleDeleteMeal = (id) => {
    setState((s) => ({
      ...s,
      meals: (s.meals || []).filter((m) => m.id !== id),
    }));
  };

  const handleSaveWorkout = (workout) => {
    setState((s) => ({
      ...s,
      workouts: [...(s.workouts || []), workout],
    }));
  };

  const handleDeleteWorkout = (id) => {
    setState((s) => ({
      ...s,
      workouts: (s.workouts || []).filter((w) => w.id !== id),
    }));
  };

  const handleAddPhoto = (photo) => {
    setState((s) => ({
      ...s,
      photos: [...(s.photos || []), photo],
    }));
  };

  const handleDeletePhoto = (id) => {
    setState((s) => ({
      ...s,
      photos: (s.photos || []).filter((p) => p.id !== id),
      meals: (s.meals || []).filter((m) => m.photoId !== id),
    }));
  };

  const handleAppendChat = (entry) => {
    setState((s) => ({
      ...s,
      chat: [...(s.chat || []), entry],
    }));
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ app: 'AUREN', user: user.username, profile, state }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auren-${user.username}-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="bg-grid-3d pointer-events-none fixed inset-0 z-0" />

      {/* Design Spells Inspired Obsidian Black Floating Pill Navbar */}
      <nav className="sticky top-3 z-50 mx-auto flex w-full max-w-6xl justify-center px-3 sm:px-6">
        <div className="floating-pill flex w-full flex-wrap items-center justify-between gap-2 rounded-3xl px-3 py-2 sm:rounded-full sm:px-3.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1.5 pr-3 transition-transform hover:scale-[1.02] active:scale-95"
            >
              <span className="icon-3d h-7 w-7 rounded-full">
                <Sparkles size={13} />
              </span>
              <span className="font-display text-sm font-bold tracking-tight text-white">AUREN</span>
            </button>

            <div className="flex flex-wrap items-center gap-1">
              {TABS.map(([id, label, Icon]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`pill-tab ${active ? 'pill-tab-active' : 'pill-tab-idle'}`}
                  >
                    <Icon size={13} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleWeightUnit}
              title="Switch kg / lbs"
              className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:border-blue-400 hover:bg-blue-600 active:scale-95"
            >
              {profile.weightUnit === 'lb' ? 'lbs' : 'kg'}
            </button>
            <button
              type="button"
              onClick={toggleHeightUnit}
              title="Switch cm / ft"
              className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:border-blue-400 hover:bg-blue-600 active:scale-95"
            >
              {profile.heightUnit === 'ft' ? 'ft/in' : 'cm'}
            </button>

            <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-[#050811] px-3 py-1 text-xs text-slate-300 lg:flex">
              <UserRound size={12} className="text-blue-400" />
              <span className="font-bold text-white">{user.username}</span>
              <span className="text-slate-600">·</span>
              <span>{formatWeight(profile.weightKg, profile.weightUnit, 1)}</span>
              <span className="text-slate-600">·</span>
              <span>{formatHeight(profile.heightCm, profile.heightUnit)}</span>
            </div>

            <button
              type="button"
              onClick={onEditProfile}
              className="rounded-full border border-white/15 bg-white/10 p-2 text-white transition-colors hover:bg-blue-600"
              title="Edit profile"
              aria-label="Edit profile"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-full border border-white/15 bg-white/10 p-2 text-white transition-colors hover:bg-red-600"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </nav>

      {/* Main White + Blue + Black 3D Canvas */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        {tab === 'overview' && (
          <OverviewTab
            profile={profile}
            state={state}
            volume={volume}
            recovery={recovery}
            onLogWeight={handleLogWeight}
            onAddMeal={handleAddMeal}
            onDeleteMeal={handleDeleteMeal}
            onStartQuickWorkout={(splitName) => {
              setQuickExerciseIds(null);
              setQuickWorkoutTitle(splitName);
              setTab('train');
            }}
            onStartSuggestedWorkout={(ids) => {
              setQuickWorkoutTitle('Coach Suggested');
              setQuickExerciseIds(ids);
              setTab('train');
            }}
            onOpenCoach={() => setTab('coach')}
          />
        )}

        {tab === 'train' && (
          <WorkoutTab
            profile={profile}
            workouts={state.workouts}
            restSecondsDefault={state.settings?.restSeconds || 150}
            initialDraftTitle={quickWorkoutTitle}
            initialExerciseIds={quickExerciseIds}
            onClearInitialDraft={() => {
              setQuickWorkoutTitle(null);
              setQuickExerciseIds(null);
            }}
            onSaveWorkout={handleSaveWorkout}
            onDeleteWorkout={handleDeleteWorkout}
          />
        )}

        {tab === 'coach' && (
          <PhysiqueCoachTab
            profile={profile}
            state={state}
            volume={volume}
            onAddPhoto={handleAddPhoto}
            onDeletePhoto={handleDeletePhoto}
            onAddMeal={handleAddMeal}
            onAppendChat={handleAppendChat}
            onClearChat={() => setState((s) => ({ ...s, chat: [] }))}
          />
        )}

        {tab === 'settings' && (
          <div className="mx-auto max-w-2xl space-y-6 animate-fade-up">
            <div className="surface-3d p-6 space-y-5">
              <div>
                <span className="rounded-full bg-blue-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  AUREN SETTINGS · {user.username.toUpperCase()}
                </span>
                <h2 className="font-display mt-1.5 text-xl font-bold tracking-tight text-slate-950">Coach, Units &amp; Vault</h2>
                <p className="text-xs text-slate-500">
                  All workouts, physique photos, meals, and chat are isolated strictly to <strong className="text-slate-900">{user.username}</strong>.
                </p>
              </div>

              <div>
                <label className="label">Anthropic API Key (Optional · enables live Claude Vision)</label>
                <input
                  type="password"
                  value={state.settings?.apiKey || ''}
                  onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, apiKey: e.target.value.trim() } }))}
                  placeholder="sk-ant-... (leave blank for built-in AUREN Smart Coach)"
                  className="input"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Default Rest Timer (seconds)</label>
                  <input
                    type="number"
                    min="30"
                    max="600"
                    value={state.settings?.restSeconds ?? 150}
                    onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, restSeconds: Number(e.target.value) || 150 } }))}
                    className="input"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setState((s) => ({ ...s, nutrition: personalizedNutrition(profile) }))}
                    className="btn w-full py-2.5 text-xs"
                  >
                    <RefreshCw size={14} className="text-blue-600" />
                    <span>Recalculate Macros from Profile</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
                <button type="button" onClick={onEditProfile} className="btn flex-1">
                  <Pencil size={14} className="text-blue-600" />
                  <span>Edit Profile &amp; Units</span>
                </button>
                <button type="button" onClick={exportBackup} className="btn flex-1">
                  <Download size={14} className="text-blue-600" />
                  <span>Export JSON Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearUserState(user.username);
                    setState(loadState(user.username, profile));
                  }}
                  className="btn border-red-200 text-red-600 hover:border-red-400 hover:text-red-700"
                >
                  <Trash2 size={14} />
                  <span>Reset My Logs</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Obsidian Black Brand Footer */}
      <footer className="relative z-10 border-t border-slate-800 bg-[#070b14] px-6 py-8 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="icon-3d h-8 w-8 rounded-full">
              <Sparkles size={14} />
            </span>
            <div>
              <p className="font-display font-bold tracking-tight text-white">AUREN — Understand Your Evolution.</p>
              <p>Premium health technology · Developed by Aman Sharma Developer</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-medium text-slate-200">
              Profile: {profile.age}y · {formatWeight(profile.weightKg, profile.weightUnit, 1)} · {formatHeight(profile.heightCm, profile.heightUnit)}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
