import { useState } from 'react';
import {
  weightInputToKg,
  heightInputToCm,
  cmToFtIn,
  kgToLb,
  WEIGHT_UNITS,
  HEIGHT_UNITS,
  bmi,
  bmiCategory,
} from '../lib/units.js';
import { Check, Sparkles, Wand2 } from 'lucide-react';

const ACTIVITY = [
  ['sedentary', 'Desk job, light daily steps'],
  ['light', 'Light training 1–2× / week'],
  ['moderate', 'Training 3–4× / week'],
  ['high', 'Training 5–6× / week'],
  ['athlete', 'Daily or two-a-day training'],
];

const GOALS = [
  ['strength', 'Build strength'],
  ['muscle', 'Build muscle'],
  ['recomp', 'Recomposition'],
  ['fatloss', 'Lose fat'],
];

export default function ProfileForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(() => ({
    age: initial?.age ?? '25',
    sex: initial?.sex ?? 'male',
    weightUnit: initial?.weightUnit ?? 'kg',
    heightUnit: initial?.heightUnit ?? 'cm',
    weight: initial
      ? (initial.weightUnit === 'lb' ? kgToLb(initial.weightKg).toFixed(1) : initial.weightKg.toFixed(1))
      : '75',
    heightCm: initial?.heightCm ? String(Math.round(initial.heightCm)) : '178',
    ft: initial?.heightCm ? String(cmToFtIn(initial.heightCm).ft) : '5',
    inches: initial?.heightCm ? String(cmToFtIn(initial.heightCm).inches) : '10',
    bodyFatPct: initial?.bodyFatPct ?? '',
    activity: initial?.activity ?? 'moderate',
    goal: initial?.goal ?? 'recomp',
    experience: initial?.experience ?? 'intermediate',
  }));
  const [err, setErr] = useState('');

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const switchWeightUnit = (nextUnit) => {
    if (nextUnit === f.weightUnit) return;
    const currentKg = weightInputToKg(f.weight, f.weightUnit);
    const converted = currentKg
      ? (nextUnit === 'lb' ? kgToLb(currentKg).toFixed(1) : currentKg.toFixed(1))
      : nextUnit === 'lb' ? '165' : '75';
    setF((s) => ({ ...s, weightUnit: nextUnit, weight: converted }));
  };

  const switchHeightUnit = (nextUnit) => {
    if (nextUnit === f.heightUnit) return;
    const currentCm = heightInputToCm({ unit: f.heightUnit, cm: f.heightCm, ft: f.ft, inches: f.inches || 0 });
    if (nextUnit === 'ft') {
      const { ft, inches } = currentCm ? cmToFtIn(currentCm) : { ft: 5, inches: 10 };
      setF((s) => ({ ...s, heightUnit: 'ft', ft: String(ft), inches: String(inches) }));
    } else {
      setF((s) => ({ ...s, heightUnit: 'cm', heightCm: currentCm ? String(Math.round(currentCm)) : '178' }));
    }
  };

  const applySuggestionPreset = () => {
    setErr('');
    setF((s) => ({
      ...s,
      age: s.age || '25',
      weight: s.weightUnit === 'lb' ? '165' : '75',
      heightCm: '178',
      ft: '5',
      inches: '10',
      goal: 'recomp',
      experience: 'intermediate',
      activity: 'moderate',
    }));
  };

  const submit = (e) => {
    e.preventDefault();
    const age = Math.round(Number(f.age));
    if (!Number.isFinite(age) || age < 13 || age > 100) {
      return setErr('Enter an age between 13 and 100.');
    }
    const weightKg = weightInputToKg(f.weight, f.weightUnit);
    if (!weightKg || weightKg < 25 || weightKg > 350) {
      return setErr(
        f.weightUnit === 'lb'
          ? 'Enter a valid weight in lbs (e.g. 110–350 lbs).'
          : 'Enter a valid weight in kg (e.g. 45–160 kg).'
      );
    }
    const heightCm = heightInputToCm({
      unit: f.heightUnit,
      cm: f.heightCm,
      ft: f.ft,
      inches: f.inches === '' ? 0 : f.inches,
    });
    if (!heightCm || heightCm < 100 || heightCm > 250) {
      return setErr(
        f.heightUnit === 'ft'
          ? 'Enter height in feet & inches (0–11 in).'
          : 'Enter height in cm (e.g. 140–220 cm).'
      );
    }
    const bf = f.bodyFatPct === '' ? null : Number(f.bodyFatPct);
    if (bf !== null && (!Number.isFinite(bf) || bf < 3 || bf > 60)) {
      return setErr('Body fat % should be 3–60%, or left blank.');
    }
    setErr('');
    onSave({
      age,
      sex: f.sex,
      weightKg,
      heightCm,
      bodyFatPct: bf,
      weightUnit: f.weightUnit,
      heightUnit: f.heightUnit,
      activity: f.activity,
      goal: f.goal,
      experience: f.experience,
      updatedAt: Date.now(),
    });
  };

  const preview = (() => {
    const w = weightInputToKg(f.weight, f.weightUnit);
    const h = heightInputToCm({
      unit: f.heightUnit,
      cm: f.heightCm,
      ft: f.ft,
      inches: f.inches === '' ? 0 : f.inches,
    });
    return bmi(w, h);
  })();

  const weightPresets = f.weightUnit === 'lb' ? ['135', '165', '190', '215'] : ['60', '75', '85', '95'];
  const heightPresets =
    f.heightUnit === 'ft'
      ? [
          { label: '5′ 6″', ft: '5', inches: '6' },
          { label: '5′ 10″', ft: '5', inches: '10' },
          { label: '6′ 1″', ft: '6', inches: '1' },
        ]
      : [
          { label: '168 cm', cm: '168' },
          { label: '178 cm', cm: '178' },
          { label: '185 cm', cm: '185' },
        ];

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs">
        <span className="font-medium text-slate-700">
          Unit-matched hints active for <strong className="text-blue-700">{f.weightUnit === 'lb' ? 'lbs' : 'kg'}</strong> &amp;{' '}
          <strong className="text-blue-700">{f.heightUnit === 'ft' ? 'ft / in' : 'cm'}</strong>
        </span>
        <button type="button" onClick={applySuggestionPreset} className="inline-flex items-center gap-1.5 font-bold text-blue-700 hover:underline">
          <Wand2 size={13} />
          <span>Use suggested defaults</span>
        </button>
      </div>

      <Section title="01 · Basics">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Age (years)">
            <input type="number" inputMode="numeric" value={f.age} onChange={set('age')} placeholder="25" className="input" />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['20', '25', '30', '35'].map((v) => (
                <QuickChip key={v} active={String(f.age) === v} onClick={() => setF((s) => ({ ...s, age: v }))}>
                  {v}y
                </QuickChip>
              ))}
            </div>
          </Field>
          <Field label="Biological sex">
            <Segmented
              value={f.sex}
              onChange={(v) => setF((s) => ({ ...s, sex: v }))}
              options={[['male', 'Male'], ['female', 'Female'], ['other', 'Other']]}
            />
          </Field>
        </div>
      </Section>

      <Section title="02 · Body & Unit Preferences">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={`Weight (${f.weightUnit === 'lb' ? 'lbs' : 'kg'})`}
            action={
              <Segmented
                small
                value={f.weightUnit}
                onChange={switchWeightUnit}
                options={WEIGHT_UNITS.map((u) => [u, u === 'lb' ? 'lbs' : 'kg'])}
              />
            }
          >
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              value={f.weight}
              onChange={set('weight')}
              placeholder={f.weightUnit === 'kg' ? 'e.g. 75.0 kg' : 'e.g. 165.0 lbs'}
              className="input"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-slate-500">
                Hint ({f.weightUnit === 'lb' ? 'lbs' : 'kg'}):
              </span>
              {weightPresets.map((w) => (
                <QuickChip key={w} active={String(f.weight) === w} onClick={() => setF((s) => ({ ...s, weight: w }))}>
                  {w} {f.weightUnit === 'lb' ? 'lbs' : 'kg'}
                </QuickChip>
              ))}
            </div>
          </Field>

          <Field
            label={`Height (${f.heightUnit === 'ft' ? 'feet / inches' : 'cm'})`}
            action={
              <Segmented
                small
                value={f.heightUnit}
                onChange={switchHeightUnit}
                options={HEIGHT_UNITS.map((u) => [u, u === 'cm' ? 'cm' : 'ft / in'])}
              />
            }
          >
            {f.heightUnit === 'cm' ? (
              <input
                type="number"
                step="0.5"
                inputMode="decimal"
                value={f.heightCm}
                onChange={set('heightCm')}
                placeholder="e.g. 178 cm"
                className="input"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" inputMode="numeric" value={f.ft} onChange={set('ft')} placeholder="5 ft" className="input" />
                <input type="number" inputMode="numeric" value={f.inches} onChange={set('inches')} placeholder="10 in" className="input" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-slate-500">Quick pick:</span>
              {heightPresets.map((hp) => (
                <QuickChip
                  key={hp.label}
                  active={
                    f.heightUnit === 'cm'
                      ? String(f.heightCm) === hp.cm
                      : String(f.ft) === hp.ft && String(f.inches) === hp.inches
                  }
                  onClick={() =>
                    setF((s) =>
                      f.heightUnit === 'cm' ? { ...s, heightCm: hp.cm } : { ...s, ft: hp.ft, inches: hp.inches }
                    )
                  }
                >
                  {hp.label}
                </QuickChip>
              ))}
            </div>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          <Field label="Body fat % (optional — coach estimates if blank)">
            <input type="number" step="0.1" inputMode="decimal" value={f.bodyFatPct} onChange={set('bodyFatPct')} placeholder="Optional (e.g. 16)" className="input" />
          </Field>
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-white shadow-md">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-400">Live BMI preview</span>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="font-display text-xl font-bold tracking-tight text-white">{preview ? preview.toFixed(1) : '—'}</span>
              <span className="rounded-full bg-blue-600/25 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
                {bmiCategory(preview) || 'Enter stats'}
              </span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="03 · Coaching Goal & Experience">
        <Field label="Primary Goal">
          <Segmented value={f.goal} onChange={(v) => setF((s) => ({ ...s, goal: v }))} options={GOALS} wrap />
        </Field>
        <Field label="Training Experience">
          <Segmented
            value={f.experience}
            onChange={(v) => setF((s) => ({ ...s, experience: v }))}
            options={[['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]}
          />
        </Field>
        <Field label="Weekly Activity">
          <div className="grid gap-2">
            {ACTIVITY.map(([k, l]) => {
              const active = f.activity === k;
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setF((s) => ({ ...s, activity: k }))}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all duration-150 ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-950 shadow-[0_3px_0_#bfdbfe]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950'
                  }`}
                >
                  <span>{l}</span>
                  {active && <Check size={14} className="text-blue-600" />}
                </button>
              );
            })}
          </div>
        </Field>
      </Section>

      {err && (
        <div className="animate-fade-up rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {err}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        {onCancel && <button type="button" onClick={onCancel} className="btn flex-1">Cancel</button>}
        <button type="submit" className="btn-accent flex-1 py-3 text-sm">
          <Sparkles size={14} />
          <span>Save Profile &amp; Launch Studio</span>
        </button>
      </div>
    </form>
  );
}

function QuickChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-all ${
        active
          ? 'bg-blue-600 text-white shadow-sm'
          : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
      }`}
    >
      {children}
    </button>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-blue-600">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, action, children }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">{label}</span>
        {action}
      </div>
      {children}
    </div>
  );
}

function Segmented({ value, onChange, options, small, wrap }) {
  return (
    <div className={`flex ${wrap ? 'flex-wrap' : ''} gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1`}>
      {options.map(([k, l]) => {
        const active = value === k;
        return (
          <button
            type="button"
            key={k}
            onClick={() => onChange(k)}
            className={`rounded-lg font-bold transition-all duration-150 active:scale-95 ${
              small ? 'px-2.5 py-1 text-[11px]' : 'flex-1 px-3 py-1.5 text-xs'
            } ${
              active
                ? 'bg-slate-950 text-white shadow-[0_2px_0_#020617]'
                : 'text-slate-600 hover:bg-white hover:text-slate-950'
            }`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
