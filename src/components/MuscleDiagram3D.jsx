import { useState } from 'react';
import { MUSCLES, LANDMARKS } from '../data/landmarks.js';

const STATE_PALETTE = {
  recovered: { grad: 'url(#aurenReady)', stroke: '#60a5fa', glow: '#3b82f6', dot: 'bg-blue-500', label: 'Ready' },
  recovering: { grad: 'url(#aurenRecovering)', stroke: '#fbbf24', glow: '#f59e0b', dot: 'bg-amber-400', label: 'Recovering' },
  fatigued: { grad: 'url(#aurenFatigued)', stroke: '#f87171', glow: '#ef4444', dot: 'bg-red-500', label: 'Fatigued' },
  untrained: { grad: 'url(#aurenIdle)', stroke: '#475569', glow: '#3b82f6', dot: 'bg-slate-500', label: 'Untrained' },
};

const POSTERIOR_MUSCLES = new Set(['Back', 'Triceps', 'Glutes', 'Hamstrings']);

export default function MuscleDiagram3D({
  recovery = {},
  volume = {},
  selectedMuscle,
  onSelectMuscle,
}) {
  const [view, setView] = useState('dual'); // 'dual' | 'front' | 'back'
  const [hovered, setHovered] = useState(null);

  const activeMuscle = hovered || selectedMuscle;
  const activeState = recovery[activeMuscle]?.state || 'untrained';
  const activeVol = volume[activeMuscle] ?? 0;
  const activeMax = LANDMARKS[activeMuscle]?.mav ?? 14;

  const pick = (muscle) => {
    onSelectMuscle(muscle);
    if (view === 'front' && POSTERIOR_MUSCLES.has(muscle)) setView('back');
    if (view === 'back' && (muscle === 'Chest' || muscle === 'Biceps' || muscle === 'Core' || muscle === 'Quads')) {
      setView('front');
    }
  };

  const regionProps = (muscle) => {
    const st = recovery[muscle]?.state || 'untrained';
    const pal = STATE_PALETTE[st];
    const isSelected = selectedMuscle === muscle;
    const isHovered = hovered === muscle;
    return {
      fill: pal.grad,
      stroke: isSelected || isHovered ? '#ffffff' : pal.stroke,
      strokeWidth: isSelected ? 1.8 : isHovered ? 1.5 : 0.9,
      opacity: selectedMuscle && !isSelected && !isHovered ? 0.72 : 1,
      filter: isSelected ? 'url(#muscleGlow)' : undefined,
      className: 'cursor-pointer transition-all duration-200',
      onClick: () => pick(muscle),
      onMouseEnter: () => setHovered(muscle),
      onMouseLeave: () => setHovered(null),
    };
  };

  return (
    <div className="relative flex flex-col justify-between rounded-2xl border border-blue-500/25 bg-[#050811] p-4 shadow-inner">
      {/* Scanner Header + View Mode Switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_#3b82f6]" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-200">
            3D Anatomy Map
          </span>
        </div>

        <div className="flex rounded-full border border-white/10 bg-[#0b1120] p-0.5 text-[10px] font-bold">
          {[
            ['dual', 'Front + Back'],
            ['front', 'Front'],
            ['back', 'Back'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              className={`rounded-full px-2.5 py-0.5 transition-colors ${
                view === k ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Live Hover / Selected Floating Callout */}
      <div className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px]">
        <span className="font-bold text-white">
          {activeMuscle}
          <span className="ml-1.5 font-normal text-slate-400">· {STATE_PALETTE[activeState].label}</span>
        </span>
        <span className="font-mono font-semibold text-blue-300">
          {activeVol} / {activeMax} sets
        </span>
      </div>

      {/* Sculpted Dual Anterior & Posterior SVG Stage */}
      <div className="relative flex items-center justify-center py-1">
        <div className="pointer-events-none absolute inset-x-6 bottom-1 h-5 rounded-full bg-blue-600/20 blur-xl" />
        <svg
          viewBox={view === 'dual' ? '0 0 360 285' : view === 'front' ? '0 0 180 285' : '180 0 180 285'}
          className={view === 'dual' ? 'h-64 w-full max-w-[350px]' : 'h-64 w-full max-w-[210px]'}
        >
          <defs>
            <radialGradient id="aurenShell" cx="45%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="65%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#050811" />
            </radialGradient>
            <linearGradient id="aurenReady" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#bfdbfe" />
              <stop offset="45%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="aurenRecovering" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="aurenFatigued" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fecaca" />
              <stop offset="50%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="aurenIdle" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="55%" stopColor="#263244" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>
            <filter id="muscleGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#60a5fa" floodOpacity="0.9" />
            </filter>
          </defs>

          {/* ================= ANTERIOR (FRONT) FIGURE [0..180] ================= */}
          <g>
            {/* 3D Holographic Pedestal */}
            <ellipse cx="90" cy="266" rx="56" ry="7" fill="none" stroke="rgba(59,130,246,0.4)" strokeWidth="1.2" />
            <ellipse cx="90" cy="266" rx="40" ry="4" fill="rgba(37,99,235,0.22)" />
            <text x="90" y="280" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
              ANTERIOR
            </text>

            {/* Head & Sculpted Jaw / Neck */}
            <path d="M78 20 C78 10, 102 10, 102 20 L100 34 C96 40, 84 40, 80 34 Z" fill="url(#aurenShell)" stroke="#334155" strokeWidth="1" />
            <path d="M81 36 L99 36 L104 49 L76 49 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />

            {/* Base Torso & Forearm/Ankle Shell */}
            <path d="M54 54 L126 54 L112 138 L68 138 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="1" />
            <path d="M27 110 L39 112 L34 146 L24 144 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />
            <path d="M141 112 L153 110 L156 144 L146 146 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />
            <path d="M68 138 L112 138 L118 152 L62 152 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />

            {/* Upper Traps accent */}
            <path d="M75 49 L60 54 L72 56 Z M105 49 L120 54 L108 56 Z" {...regionProps('Back')} />

            {/* Shoulders (Anterior/Lateral Deltoids) */}
            <path d="M58 51 C44 51, 38 64, 42 78 C49 77, 56 71, 60 61 Z" {...regionProps('Shoulders')} />
            <path d="M122 51 C136 51, 142 64, 138 78 C131 77, 124 71, 120 61 Z" {...regionProps('Shoulders')} />

            {/* Chest (Sculpted Pectoralis Major halves with sternal split) */}
            <path d="M60 56 C72 54, 86 58, 88 64 L88 83 C74 87, 60 83, 56 72 C55 64, 57 58, 60 56 Z" {...regionProps('Chest')} />
            <path d="M120 56 C108 54, 94 58, 92 64 L92 83 C106 87, 120 83, 124 72 C125 64, 123 58, 120 56 Z" {...regionProps('Chest')} />

            {/* Biceps (Sculpted muscle bellies) */}
            <path d="M40 79 C32 86, 30 100, 35 110 C42 110, 47 101, 48 84 Z" {...regionProps('Biceps')} />
            <path d="M140 79 C148 86, 150 100, 145 110 C138 110, 133 101, 132 84 Z" {...regionProps('Biceps')} />

            {/* Core (6-Pack Rectus Abdominis + Lateral Obliques) */}
            <g {...regionProps('Core')}>
              <rect x="75" y="86" width="13" height="11" rx="3" />
              <rect x="92" y="86" width="13" height="11" rx="3" />
              <rect x="75" y="100" width="13" height="11" rx="3" />
              <rect x="92" y="100" width="13" height="11" rx="3" />
              <rect x="76" y="114" width="12" height="13" rx="4" />
              <rect x="92" y="114" width="12" height="13" rx="4" />
              <path d="M62 84 L71 89 L72 126 L65 123 Z" />
              <path d="M118 84 L109 89 L108 126 L115 123 Z" />
            </g>

            {/* Quads (Sweeping Vastus Lateralis, Rectus Femoris & Teardrop Medialis) */}
            <g {...regionProps('Quads')}>
              <path d="M60 150 C54 166, 56 188, 66 205 L78 205 C84 188, 86 168, 85 150 Z" />
              <path d="M120 150 C126 166, 124 188, 114 205 L102 205 C96 188, 94 168, 95 150 Z" />
              <line x1="72" y1="156" x2="71" y2="198" stroke="rgba(5,8,17,0.5)" strokeWidth="1.2" />
              <line x1="108" y1="156" x2="109" y2="198" stroke="rgba(5,8,17,0.5)" strokeWidth="1.2" />
            </g>

            {/* Calves / Shins (Front flare) */}
            <path d="M66 212 C60 226, 63 244, 68 258 L77 258 C80 242, 81 224, 78 212 Z" {...regionProps('Calves')} />
            <path d="M114 212 C120 226, 117 244, 112 258 L103 258 C100 242, 99 224, 102 212 Z" {...regionProps('Calves')} />
          </g>

          {/* ================= POSTERIOR (BACK) FIGURE [180..360] ================= */}
          <g transform="translate(180,0)">
            {/* 3D Holographic Pedestal */}
            <ellipse cx="90" cy="266" rx="56" ry="7" fill="none" stroke="rgba(59,130,246,0.4)" strokeWidth="1.2" />
            <ellipse cx="90" cy="266" rx="40" ry="4" fill="rgba(37,99,235,0.22)" />
            <text x="90" y="280" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
              POSTERIOR
            </text>

            {/* Back of Head & Neck */}
            <path d="M78 20 C78 10, 102 10, 102 20 L100 35 L80 35 Z" fill="url(#aurenShell)" stroke="#334155" strokeWidth="1" />
            <path d="M80 35 L100 35 L105 49 L75 49 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />

            {/* Base Back Shell & Forearms */}
            <path d="M54 54 L126 54 L112 132 L68 132 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="1" />
            <path d="M27 110 L39 112 L34 146 L24 144 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />
            <path d="M141 112 L153 110 L156 144 L146 146 Z" fill="url(#aurenShell)" stroke="#1e293b" strokeWidth="0.9" />

            {/* Back: Upper/Mid Traps + Wide Flaring Lats + Lower Erectors */}
            <g {...regionProps('Back')}>
              {/* Trap Diamond */}
              <path d="M74 47 L106 47 L113 60 L90 88 L67 60 Z" />
              {/* Left & Right Lat Wings */}
              <path d="M62 63 L87 86 L72 119 C60 108, 54 84, 62 63 Z" />
              <path d="M118 63 L93 86 L108 119 C120 108, 126 84, 118 63 Z" />
              {/* Lower Erector Spine Columns */}
              <rect x="78" y="96" width="10" height="28" rx="4" />
              <rect x="92" y="96" width="10" height="28" rx="4" />
            </g>

            {/* Posterior Shoulders (Rear Delts) */}
            <path d="M58 51 C44 51, 38 64, 42 78 C49 77, 56 71, 60 61 Z" {...regionProps('Shoulders')} />
            <path d="M122 51 C136 51, 142 64, 138 78 C131 77, 124 71, 120 61 Z" {...regionProps('Shoulders')} />

            {/* Triceps (Horseshoe heads) */}
            <path d="M40 79 C31 85, 29 102, 35 111 C42 110, 48 99, 48 84 Z" {...regionProps('Triceps')} />
            <path d="M140 79 C149 85, 151 102, 145 111 C138 110, 132 99, 132 84 Z" {...regionProps('Triceps')} />

            {/* Glutes (Sculpted Maximus & Medius halves) */}
            <g {...regionProps('Glutes')}>
              <path d="M68 128 C60 135, 58 150, 64 157 C74 159, 86 155, 89 146 L89 129 Z" />
              <path d="M112 128 C120 135, 122 150, 116 157 C106 159, 94 155, 91 146 L91 129 Z" />
            </g>

            {/* Hamstrings (Posterior thigh sweep) */}
            <g {...regionProps('Hamstrings')}>
              <path d="M62 158 C56 173, 58 193, 66 206 L79 206 C85 192, 86 173, 84 158 Z" />
              <path d="M118 158 C124 173, 122 193, 114 206 L101 206 C95 192, 94 173, 96 158 Z" />
            </g>

            {/* Calves (Diamond Gastrocnemius split) */}
            <g {...regionProps('Calves')}>
              <path d="M65 212 C58 223, 60 238, 67 248 L70 258 L76 258 L79 246 C83 236, 82 222, 78 212 Z" />
              <path d="M115 212 C122 223, 120 238, 113 248 L110 258 L104 258 L101 246 C97 236, 98 222, 102 212 Z" />
            </g>
          </g>
        </svg>
      </div>

      {/* Muscle Selector Pills */}
      <div className="mt-2 flex flex-wrap justify-center gap-1">
        {MUSCLES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => pick(m)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-all ${
              selectedMuscle === m
                ? 'bg-blue-600 text-white shadow-[0_2px_8px_rgba(37,99,235,0.6)]'
                : 'bg-white/[0.06] text-slate-400 hover:bg-white/[0.14] hover:text-white'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Readiness Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-2.5 text-[10px] text-slate-400">
        {Object.entries(STATE_PALETTE).map(([k, v]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${v.dot}`} />
            <span>{v.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
