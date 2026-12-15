import { useEffect, useState } from 'react';
import { Code2, Sparkles } from 'lucide-react';

export default function SplashScreen({ onDone }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1750);
    const doneTimer = setTimeout(() => onDone?.(), 2100);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[9000] flex flex-col items-center justify-center bg-[#060913] px-6 text-white transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Ambient blue radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(650px_380px_at_50%_45%,rgba(37,99,235,0.28),transparent_70%)]" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center animate-pop-in">
        {/* 3D Floating Emblem */}
        <div className="icon-3d animate-float mb-6 h-16 w-16 rounded-2xl border-blue-400/50">
          <Sparkles size={28} />
        </div>

        <span className="mb-3 rounded-full border border-blue-500/35 bg-blue-600/15 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-blue-300">
          Premium Health Technology
        </span>

        <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl">
          AUREN
        </h1>
        <p className="mt-2 text-sm font-medium tracking-wide text-slate-300">
          Understand Your Evolution.
        </p>

        {/* Developer Opening Credit */}
        <div className="mt-8 flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.05] px-5 py-3 shadow-[0_6px_0_#02040a]">
          <Code2 size={16} className="text-blue-400" />
          <div className="text-left">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Engineered By
            </div>
            <div className="font-display text-sm font-bold tracking-tight text-white">
              Aman Sharma <span className="text-blue-400">Developer</span>
            </div>
          </div>
        </div>

        {/* 2-second Progress Loader */}
        <div className="mt-8 h-1.5 w-64 overflow-hidden rounded-full bg-slate-800">
          <div className="animate-splash-bar h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-white shadow-[0_0_12px_rgba(59,130,246,0.85)]" />
        </div>
      </div>
    </div>
  );
}
