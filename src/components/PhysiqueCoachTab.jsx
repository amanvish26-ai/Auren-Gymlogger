import { useEffect, useRef, useState } from 'react';
import { getProvider } from '../ai/provider.js';
import { formatWeight, formatHeight, bmi, bmiCategory } from '../lib/units.js';
import { MUSCLES } from '../data/landmarks.js';
import { volumeStatus } from '../engine/index.js';
import { uid } from '../data/repo.js';
import { Camera, CheckCircle2, MessageSquare, Send, Sparkles, Trash2, Upload, Utensils, ArrowLeftRight } from 'lucide-react';

async function compressImage(file, maxDim = 760) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.82);
}

const QUICK_PROMPTS = [
  'Analyze my physique & progress',
  'What should I train today?',
  'Check my protein & calorie targets',
  'How is my recovery looking?',
];

export default function PhysiqueCoachTab({
  profile,
  state,
  volume,
  onAddPhoto,
  onDeletePhoto,
  onAddMeal,
  onAppendChat,
  onClearChat,
}) {
  const fileRef = useRef(null);
  const chatEndRef = useRef(null);
  const [kind, setKind] = useState('physique');
  const [note, setNote] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadPreview, setUploadPreview] = useState(null);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [photoErr, setPhotoErr] = useState('');

  const [msg, setMsg] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [state.chat?.length, chatBusy]);

  const wUnit = profile.weightUnit || 'kg';
  const todayISO = new Date().toISOString().slice(0, 10);
  const provider = getProvider(state.settings?.apiKey);
  const physiqueLogs = (state.photos || []).filter((p) => p.kind === 'physique');
  const todaysPhysiqueCount = physiqueLogs.filter((p) => p.date === todayISO).length;
  const firstPhysique = physiqueLogs[0];
  const latestPhysique = physiqueLogs[physiqueLogs.length - 1];
  const b = bmi(profile.weightKg, profile.heightCm);

  const todaysMeals = (state.meals || []).filter((m) => m.date === todayISO);
  const consumedToday = todaysMeals.reduce(
    (acc, m) => ({
      kcal: acc.kcal + (m.kcal || 0),
      proteinG: acc.proteinG + (m.proteinG || 0),
      carbsG: acc.carbsG + (m.carbsG || 0),
      fatG: acc.fatG + (m.fatG || 0),
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoErr('');
    setUploadSuccess('');
    setAnalyzing(true);
    setUploadStage('Uploading & compressing image…');
    try {
      const dataUrl = await compressImage(file);
      setUploadPreview(dataUrl);
      setUploadStage(kind === 'meal' ? 'Scanning food plate & macros…' : kind === 'physique' ? 'Scanning physique & symmetry…' : 'Identifying gym station…');

      const analysis = await provider.analyzeImage({
        kind,
        dataUrl,
        profile,
        note,
        previousPhysique: latestPhysique?.analysis || null,
      });

      const photoId = uid();
      onAddPhoto({
        id: photoId,
        date: todayISO,
        kind,
        note: note.trim(),
        weightKg: profile.weightKg,
        dataUrl,
        analysis,
      });

      // Automatically log uploaded meal photos into Today's Macros!
      if (kind === 'meal' && analysis?.macros) {
        onAddMeal({
          name: analysis.title || note.trim() || 'Scanned Meal Photo',
          kcal: analysis.macros.kcal,
          proteinG: analysis.macros.proteinG,
          carbsG: analysis.macros.carbsG,
          fatG: analysis.macros.fatG,
          photoId,
          imageUrl: dataUrl,
        });
        setUploadSuccess(`Meal analyzed & automatically added to Today's Macros (${analysis.macros.kcal} kcal · ${analysis.macros.proteinG}g P).`);
      } else if (kind === 'physique') {
        setUploadSuccess('Physique check-in analyzed & displayed in Physique Check-In Today.');
      } else {
        setUploadSuccess('Equipment scanned successfully.');
      }
      setNote('');
    } catch (ex) {
      setPhotoErr(ex.message || 'Could not analyze image.');
    } finally {
      setAnalyzing(false);
      setUploadPreview(null);
      setUploadStage('');
      e.target.value = '';
    }
  };

  const buildContext = () => {
    const sortedMuscles = [...MUSCLES].sort((a, b) => (volume[b] || 0) - (volume[a] || 0));
    const underTrained = MUSCLES.filter((m) => volumeStatus(m, volume[m] || 0) === 'under');
    const lastWorkout = state.workouts[state.workouts.length - 1];
    const logs = state.weightLogs || [];
    const weightDeltaKg = logs.length >= 2 ? logs[logs.length - 1].weightKg - logs[0].weightKg : 0;
    return {
      profile,
      nutrition: state.nutrition,
      consumedToday,
      weeklyTop: sortedMuscles[0] ? `${sortedMuscles[0]} (${volume[sortedMuscles[0]] || 0} sets)` : 'none',
      underTrained,
      recent: lastWorkout ? `${lastWorkout.title} on ${lastWorkout.date}` : null,
      workoutsCount: state.workouts.length,
      physiqueCount: physiqueLogs.length,
      todaysPhysiqueCount,
      weightDeltaKg,
      latestPhysique: latestPhysique ? { date: latestPhysique.date, weightKg: latestPhysique.weightKg, analysis: latestPhysique.analysis } : null,
    };
  };

  const sendPrompt = async (textToSend) => {
    const text = (textToSend ?? msg).trim();
    if (!text || chatBusy) return;
    setMsg('');
    onAppendChat({ id: uid(), role: 'user', text, ts: Date.now() });
    setChatBusy(true);
    try {
      const reply = await provider.chat({ message: text, context: buildContext() });
      onAppendChat({ id: uid(), role: 'assistant', text: reply, ts: Date.now() });
    } catch (ex) {
      onAppendChat({ id: uid(), role: 'assistant', text: `Coach note: ${ex.message || 'Request failed. Remove invalid API key in Settings to use built-in AUREN Smart Coach.'}`, ts: Date.now() });
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Ceramic White Physique & Photo Scanner */}
        <div className="surface-3d p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
            <span className="rounded-full bg-blue-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              01 · VISION &amp; BODY SCANNER
            </span>
            <span className="font-semibold text-slate-600">
              {provider.name === 'claude' ? 'Claude Vision Active' : 'AUREN Smart Coach'}
            </span>
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight text-slate-950">Body &amp; Meal Analyzer</h2>
          <p className="mt-1 text-xs text-slate-500">
            Calibrated to {profile.age}y · {formatWeight(profile.weightKg, wUnit, 1)} · {formatHeight(profile.heightCm, profile.heightUnit)} (BMI {b?.toFixed(1) ?? '—'} · {bmiCategory(b)}).
          </p>

          <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-full bg-slate-950 p-1">
            {[
              ['physique', 'Physique Check-in'],
              ['meal', 'Meal Macros'],
              ['equipment', 'Equipment'],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setKind(k); setUploadSuccess(''); }}
                className={`pill-tab justify-center py-1.5 text-[11px] ${kind === k ? 'pill-tab-active' : 'pill-tab-idle'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                kind === 'physique'
                  ? 'Pose / lighting note (e.g. Morning fasted front)'
                  : kind === 'meal'
                    ? 'Meal name hint (e.g. 4 eggs & toast, protein oats, chicken rice)'
                    : 'Optional equipment note...'
              }
              className="input text-xs"
            />
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            <button
              type="button"
              disabled={analyzing}
              onClick={() => fileRef.current?.click()}
              className="btn-accent w-full py-3 text-xs"
            >
              {analyzing ? (
                <>
                  <Sparkles size={15} className="animate-spin" />
                  <span>{uploadStage || `Uploading & analyzing ${kind}…`}</span>
                </>
              ) : (
                <>
                  <Upload size={15} />
                  <span>Upload {kind} photo</span>
                </>
              )}
            </button>

            {/* Live Image Uploading + Laser Scanning Animation */}
            {analyzing && uploadPreview && (
              <div className="animate-pop-in overflow-hidden rounded-2xl border-2 border-blue-500 bg-slate-950 p-3 text-white shadow-lg">
                <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-900">
                  <img src={uploadPreview} alt="Uploading preview" className="h-full w-full object-cover opacity-80" />
                  <div className="animate-scan-beam pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_16px_4px_rgba(59,130,246,0.9)]" />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-blue-600/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    AI VISION SCANNING…
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-blue-300">
                  <span className="font-semibold">{uploadStage}</span>
                  <span className="font-mono">AUREN Vision</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div className="animate-splash-bar h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400" />
                </div>
              </div>
            )}

            {uploadSuccess && (
              <div className="animate-fade-up flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-800">
                <CheckCircle2 size={15} className="shrink-0 text-blue-600" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            {photoErr && <p className="text-xs font-semibold text-red-600">{photoErr}</p>}
          </div>

          {physiqueLogs.length >= 2 && (
            <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <div className="mb-3 flex items-center justify-between text-xs font-bold text-blue-700">
                <span className="inline-flex items-center gap-1.5"><ArrowLeftRight size={13} /> Progress Comparison</span>
                <span>{firstPhysique.date} → {latestPhysique.date}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Baseline', item: firstPhysique },
                  { label: 'Latest', item: latestPhysique },
                ].map(({ label, item }) => (
                  <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img src={item.dataUrl} alt={label} className="h-full w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded-full bg-slate-950/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        {label} · {formatWeight(item.weightKg, wUnit, 1)}
                      </span>
                    </div>
                    <div className="p-2 text-[11px] text-slate-600">
                      Est. BF: <strong className="text-slate-950">{item.analysis?.bodyFatEstimate ?? '—'}%</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Obsidian Black AI Coach Chat */}
        <div className="surface-3d-dark flex flex-col p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span className="rounded-full bg-blue-600/25 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-300 ring-1 ring-inset ring-blue-400/40">
              02 · AUREN AI COACH
            </span>
            {state.chat.length > 0 && (
              <button type="button" onClick={onClearChat} className="text-[11px] text-slate-400 hover:text-white">
                Clear chat
              </button>
            )}
          </div>

          <div className="mb-3 flex items-center gap-2.5">
            <div className="icon-3d h-9 w-9">
              <MessageSquare size={15} />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-white">Personalized Coach</h2>
              <p className="text-[11px] text-slate-400">Live access to profile, today’s meals, workouts &amp; check-ins</p>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-all hover:border-blue-400 hover:bg-blue-600/25 hover:text-white active:scale-95"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto rounded-2xl border border-white/10 bg-[#050811] p-3.5 shadow-inner min-h-[240px] max-h-[340px]">
            {state.chat.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-slate-400">
                <Sparkles size={20} className="mb-2 text-blue-400 animate-float" />
                <p>Tap <strong className="text-white">Analyze my physique &amp; progress</strong> above or ask any training, macro, or exercise question.</p>
              </div>
            ) : (
              state.chat.map((c) => (
                <div
                  key={c.id}
                  className={`animate-fade-up max-w-[92%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    c.role === 'user'
                      ? 'ml-auto bg-blue-600 text-white font-semibold shadow-md'
                      : 'mr-auto border border-slate-200 bg-white text-slate-900 shadow-sm'
                  }`}
                >
                  {c.text}
                </div>
              ))
            )}
            {chatBusy && (
              <div className="mr-auto rounded-2xl border border-white/10 bg-slate-900 px-3.5 py-2 text-xs text-slate-300">
                Analyzing your evolution…
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt();
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Ask about physique, macros, bench press cues, or split…"
              className="input flex-1 text-xs"
            />
            <button type="submit" disabled={chatBusy || !msg.trim()} className="btn-accent px-4" aria-label="Send message">
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>

      {/* Design Spells Inspired Check-In Grid */}
      <div className="surface-3d p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
              03 · CHECK-IN TIMELINE
            </span>
            <h3 className="font-display mt-1 text-lg font-bold tracking-tight text-slate-950">Physique &amp; Meal Check-ins</h3>
          </div>
          <span className="text-xs font-medium text-slate-500">{state.photos.length} entries</span>
        </div>

        {state.photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
            <Camera size={22} className="mb-2 text-slate-400" />
            Upload your first physique or meal photo above to start tracking visual progress.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[...state.photos].reverse().map((p, idx) => (
              <div key={p.id} className="group flex flex-col gap-y-2 text-xs tracking-tight">
                <div className="flex items-center justify-between px-1 text-slate-500">
                  <span className="font-mono text-[11px]">{String(state.photos.length - idx).padStart(2, '0')} · {p.date}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold capitalize text-blue-600">{p.kind}</span>
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(p.id)}
                      className="text-slate-400 hover:text-red-600"
                      aria-label="Delete photo"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                <div className="surface-3d tilt-3d overflow-hidden p-0">
                  <div className="relative aspect-video overflow-hidden bg-slate-950">
                    <img src={p.dataUrl} alt={p.kind} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                    <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                      <span className="line-clamp-2 text-xs font-bold text-white">
                        {p.note || p.analysis?.title || p.analysis?.summary}
                      </span>
                      {p.weightKg && (
                        <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {formatWeight(p.weightKg, wUnit, 1)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 p-3.5 text-xs text-slate-600">
                    <p className="leading-relaxed text-slate-700">{p.analysis?.summary}</p>
                    {p.analysis?.focusAreas && (
                      <div className="flex flex-wrap gap-1">
                        {p.analysis.focusAreas.map((f) => (
                          <span key={f} className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-200">
                            Focus: {f}
                          </span>
                        ))}
                      </div>
                    )}
                    {p.analysis?.macros && (
                      <div className="flex items-center justify-between rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700">
                        <span className="inline-flex items-center gap-1"><Utensils size={12} /> Auto-logged to Macros</span>
                        <span className="font-mono">{p.analysis.macros.kcal} kcal · {p.analysis.macros.proteinG}g P</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
