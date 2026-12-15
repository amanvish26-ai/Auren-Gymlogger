import { useState } from 'react';
import { signIn, signUp, signInDemo } from '../lib/auth.js';
import { ArrowRight, Eye, EyeOff, Lock, Sparkles, Zap } from 'lucide-react';

export default function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const user = mode === 'signup'
        ? await signUp(username, password)
        : await signIn(username, password);
      onAuthed(user);
    } catch (ex) {
      setErr(ex?.message || 'Could not complete authentication.');
    } finally {
      setBusy(false);
    }
  };

  const quickDemo = async () => {
    setErr('');
    setBusy(true);
    try {
      const demo = await signInDemo();
      onAuthed(demo);
    } catch (ex) {
      setErr(ex?.message || 'Could not start demo session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="bg-grid-3d pointer-events-none fixed inset-0" />
      <div className="pointer-events-none fixed -top-28 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-500/15 blur-[110px]" />

      {/* Obsidian Black Floating Pill Badge */}
      <div className="animate-fade-up floating-pill relative z-10 mb-7 inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold tracking-tight text-white">
        <span className="inline-flex h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_10px_#60a5fa]" />
        <span>AUREN · Premium Health Technology</span>
      </div>

      <div className="relative z-10 w-full max-w-[440px] animate-pop-in">
        <div className="surface-3d p-7 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="icon-3d animate-float h-12 w-12">
                <Sparkles size={20} />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                  {mode === 'login' ? 'AUREN' : 'Join AUREN'}
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  Understand Your Evolution.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-950 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              {mode === 'login' ? 'Sign In' : 'New'}
            </span>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-full bg-slate-950 p-1 shadow-inner">
            <button
              type="button"
              onClick={() => { setMode('login'); setErr(''); }}
              className={`pill-tab justify-center py-2 ${mode === 'login' ? 'pill-tab-active' : 'pill-tab-idle'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setErr(''); }}
              className={`pill-tab justify-center py-2 ${mode === 'signup' ? 'pill-tab-active' : 'pill-tab-idle'}`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="auth-username">Username</label>
              <input
                id="auth-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === 'signup' ? 'Pick a username (e.g. alex)' : 'Enter your username'}
                autoComplete="username"
                className="input"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="auth-password">Password</label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 4 characters"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-900"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {err && (
              <div className="animate-fade-up rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {err}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-accent w-full py-3 text-sm">
              <Lock size={14} />
              <span>{busy ? 'Please wait…' : mode === 'signup' ? 'Create Account & Continue' : 'Sign In'}</span>
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button type="button" disabled={busy} onClick={quickDemo} className="btn-black w-full py-2.5 text-xs">
            <Zap size={14} className="text-blue-400" />
            <span>Instant Demo Login (1-Click Explore)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
