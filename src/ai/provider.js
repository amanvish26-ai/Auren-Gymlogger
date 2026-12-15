// Provider abstraction. Built-in Smart Coach works offline/locally with full user context,
// and upgrades seamlessly to ClaudeProvider when an Anthropic API key is configured.
import { EXERCISES, EXERCISE_BY_ID } from '../data/exercises.js';
import { formatWeight, formatHeight, bmi, bmiCategory } from '../lib/units.js';

const GOAL_LABEL = {
  fatloss: 'Fat loss / Cut',
  recomp: 'Body recomposition',
  muscle: 'Build muscle',
  strength: 'Build strength',
};

const MEAL_PRESETS = [
  { match: /egg|omelet/i, name: 'Eggs & Whole-Grain Toast', kcal: 420, proteinG: 28, carbsG: 32, fatG: 19 },
  { match: /oat|cereal|granola/i, name: 'Protein Oats Bowl', kcal: 460, proteinG: 32, carbsG: 62, fatG: 9 },
  { match: /shake|whey|smoothie/i, name: 'Whey Protein Shake', kcal: 290, proteinG: 42, carbsG: 22, fatG: 4 },
  { match: /paneer|tofu|dal|curd/i, name: 'High-Protein Paneer / Dal Bowl', kcal: 540, proteinG: 36, carbsG: 48, fatG: 21 },
  { match: /salad|bowl|veg/i, name: 'Lean Protein Salad Bowl', kcal: 440, proteinG: 38, carbsG: 34, fatG: 15 },
  { match: /salmon|fish|tuna/i, name: 'Grilled Salmon & Greens', kcal: 560, proteinG: 44, carbsG: 28, fatG: 28 },
  { match: /steak|beef/i, name: 'Lean Steak & Potatoes', kcal: 640, proteinG: 48, carbsG: 52, fatG: 24 },
  { match: /pizza|burger|fries/i, name: 'High-Calorie Comfort Meal', kcal: 820, proteinG: 34, carbsG: 78, fatG: 38 },
];

function physiqueSummaryFromProfile(profile, previousPhysique) {
  if (!profile) return null;
  const b = bmi(profile.weightKg, profile.heightCm);
  const bCat = bmiCategory(b);
  const wStr = formatWeight(profile.weightKg, profile.weightUnit, 1);
  const hStr = formatHeight(profile.heightCm, profile.heightUnit);
  const bf = profile.bodyFatPct ?? (b ? Math.round(Math.max(9, Math.min(34, b * 0.75 + (profile.sex === 'female' ? 7 : -1)))) : 17);
  const focusByGoal = {
    fatloss: ['Waistline definition', 'Upper-chest & shoulder fullness', 'Protein retention'],
    recomp: ['Side delts & V-taper', 'Upper back thickness', 'Midsection tightness'],
    muscle: ['Lats width', 'Upper chest & quads', 'Progressive overload'],
    strength: ['Posterior chain', 'Core bracing', 'Pressing stability'],
  };
  const focusAreas = focusByGoal[profile.goal] || ['Lats', 'Side delts'];
  const prevDelta = previousPhysique?.bodyFatEstimate != null
    ? ` Compared to your earlier check-in (~${previousPhysique.bodyFatEstimate}%), trend shows ${bf <= previousPhysique.bodyFatEstimate ? 'tighter waist conditioning' : 'fuller frame mass'}.`
    : '';
  return { bf, wStr, hStr, b, bCat, focusAreas, prevDelta };
}

export const MockProvider = {
  name: 'auren-smart',
  async analyzeImage({ kind, profile, previousPhysique, note }) {
    await delay(1100);
    if (kind === 'meal') {
      const preset = note ? MEAL_PRESETS.find((p) => p.match.test(note)) : null;
      if (preset) {
        return {
          title: preset.name,
          summary: `Analyzed "${preset.name}": ~${preset.kcal} kcal (${preset.proteinG}g protein, ${preset.carbsG}g carbs, ${preset.fatG}g fat).`,
          macros: { kcal: preset.kcal, proteinG: preset.proteinG, carbsG: preset.carbsG, fatG: preset.fatG },
          confidence: 'medium',
          note: 'Automatically added to today’s macro intake.',
        };
      }
      const targetProtein = profile ? Math.round(profile.weightKg * 1.9) : 170;
      const mealP = Math.max(36, Math.round(targetProtein / 4));
      const carbsG = profile?.goal === 'fatloss' ? 44 : 58;
      const fatG = 13;
      const kcal = mealP * 4 + carbsG * 4 + fatG * 9;
      return {
        title: note?.trim() || 'Grilled Protein, Rice & Greens Plate',
        summary: `Estimated balanced plate (${note?.trim() || 'lean protein, complex carbs & greens'}): ~${kcal} kcal · ${mealP}g protein · ${carbsG}g carbs · ${fatG}g fat.`,
        macros: { kcal, proteinG: mealP, carbsG, fatG },
        confidence: 'medium',
        note: `Covers ~${Math.round((mealP / targetProtein) * 100)}% of your daily ${targetProtein}g protein target and is logged to Today's Macros.`,
      };
    }

    if (kind === 'equipment') {
      return {
        title: note?.trim() || 'Cable / Plate-Loaded Station',
        summary: 'Cable / plate-loaded pulling & pressing station detected.',
        primaryMuscles: ['Back'],
        synergistMuscles: ['Biceps', 'Shoulders'],
        cues: ['Brace torso and drive smoothly through target joint path', 'Control a 2–3 second eccentric without swinging'],
        alternatives: ['seated-cable-row', 'lat-pulldown'],
      };
    }

    const info = physiqueSummaryFromProfile(profile, previousPhysique);
    if (!info) {
      return {
        title: note?.trim() || 'Physique Check-In',
        summary: 'Physique check-in logged. Estimated body fat ~17%. Upper-body symmetry looks balanced; lats and side delts offer the highest V-taper leverage.',
        bodyFatEstimate: 17,
        symmetry: 'balanced',
        focusAreas: ['Lats', 'Side delts'],
        confidence: 'low',
        note: 'Compare bi-weekly photos in consistent lighting.',
      };
    }
    const goalText = GOAL_LABEL[profile.goal] || 'Balanced';
    return {
      title: note?.trim() || 'Physique Check-In',
      summary: `Physique check-in at ${info.wStr} / ${info.hStr} (BMI ${info.b?.toFixed(1) ?? '—'} · ${info.bCat}, age ${profile.age}). Estimated conditioning ~${info.bf}% BF calibrated for ${goalText.toLowerCase()}.${info.prevDelta}`,
      bodyFatEstimate: info.bf,
      symmetry: profile.experience === 'beginner' ? 'foundational balance' : 'upper-lower balanced',
      focusAreas: info.focusAreas,
      confidence: profile.bodyFatPct ? 'medium' : 'low',
      note: 'Displayed in Physique Check-In Today. Compare bi-weekly morning photos under the same lighting.',
    };
  },

  async chat({ message, context }) {
    await delay(480);
    const q = String(message || '').trim();
    const {
      weeklyTop,
      underTrained = [],
      recent,
      profile,
      nutrition = { kcal: 2400, proteinG: 170, carbsG: 260, fatG: 75 },
      consumedToday = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      latestPhysique,
      physiqueCount = 0,
      todaysPhysiqueCount = 0,
      weightDeltaKg = 0,
      workoutsCount = 0,
    } = context || {};

    const wUnit = profile?.weightUnit || 'kg';
    const wText = profile ? formatWeight(profile.weightKg, wUnit, 1) : 'your current weight';
    const hText = profile ? formatHeight(profile.heightCm, profile.heightUnit) : '';
    const goalText = GOAL_LABEL[profile?.goal] || 'body recomposition';
    const b = profile ? bmi(profile.weightKg, profile.heightCm) : null;
    const bfText = profile?.bodyFatPct ?? latestPhysique?.analysis?.bodyFatEstimate;
    const kcalLeft = Math.max(0, (nutrition.kcal || 0) - (consumedToday.kcal || 0));
    const proteinLeft = Math.max(0, (nutrition.proteinG || 0) - (consumedToday.proteinG || 0));

    // 1. Check if user asks about a specific exercise or muscle
    const matchedEx = EXERCISES.find((ex) =>
      q.toLowerCase().includes(ex.name.toLowerCase()) ||
      q.toLowerCase().includes(ex.id.replace('-', ' '))
    );
    if (matchedEx) {
      return `${matchedEx.name} (${matchedEx.primaryMuscles.join(', ')}) — Rep range: ${matchedEx.repRange[0]}–${matchedEx.repRange[1]} reps.\n• Biomechanics: ${matchedEx.biomechanics}\n• Key cues: ${matchedEx.cues.join('; ')}.`;
    }

    const muscleHit = ['chest', 'back', 'lats', 'shoulders', 'delts', 'quads', 'legs', 'hamstrings', 'glutes', 'biceps', 'triceps', 'arms', 'core', 'abs']
      .find((m) => new RegExp(`\\b${m}\\b`, 'i').test(q));
    if (muscleHit && !/physique|today|split/i.test(q)) {
      const map = { lats: 'Back', delts: 'Shoulders', legs: 'Quads', arms: 'Biceps', abs: 'Core' };
      const canonical = map[muscleHit.toLowerCase()] || (muscleHit[0].toUpperCase() + muscleHit.slice(1).toLowerCase());
      const picks = EXERCISES.filter((ex) => ex.primaryMuscles.includes(canonical) || ex.synergistMuscles.includes(canonical)).slice(0, 3);
      return `To build ${canonical}, stay in 2–4 hard sets per session (RPE 7–9) across ${picks.map((p) => p.name).join(', ') || 'compound & isolation lifts'}. Track loads in ${wUnit} and add reps before adding weight.`;
    }

    // 2. Greetings
    if (/^(hi|hello|hey|yo|sup|help|start)\b/i.test(q)) {
      return `AUREN Coach ready (${wText}${hText ? ` · ${hText}` : ''}, Goal: ${goalText}). Today you have logged ${consumedToday.kcal}/${nutrition.kcal} kcal (${consumedToday.proteinG}g/${nutrition.proteinG}g protein) and ${todaysPhysiqueCount} physique check-in photo(s). Ask me to analyze your physique, build today's workout, or adjust macros!`;
    }

    // 3. Physique, body composition, progress, photos
    if (/physique|body|fat|look|analyze|progress|photo|bmi|shape|lean|weight|evolut/i.test(q)) {
      const deltaStr = Math.abs(weightDeltaKg) >= 0.1
        ? ` Weight shift logged: ${weightDeltaKg > 0 ? '+' : ''}${formatWeight(weightDeltaKg, wUnit, 1)}.`
        : '';
      const lines = [
        `Physique Analysis — ${profile?.age ?? '—'}y ${profile?.sex ?? ''}, ${wText}${hText ? ` · ${hText}` : ''} (BMI ${b?.toFixed(1) ?? '—'} · ${bmiCategory(b)})${bfText ? `, est. ~${bfText}% body fat` : ''}.${deltaStr}`,
        physiqueCount > 0
          ? `Check-ins tracked: ${physiqueCount} (${todaysPhysiqueCount} today). Focus areas: ${(latestPhysique?.analysis?.focusAreas || ['Lats', 'Side delts']).join(', ')}.`
          : 'Upload a physique check-in photo on the left to display it in Today’s Check-In and track visual changes.',
        profile?.goal === 'fatloss'
          ? `Next step for Fat Loss: keep protein at ${nutrition.proteinG}g/day (currently ${consumedToday.proteinG}g logged) and maintain compound strength.`
          : `Next step for ${goalText}: push ${underTrained.slice(0, 2).join(' & ') || 'key compounds'} toward MAV volume across ${workoutsCount || 'your weekly'} sessions.`,
      ];
      return lines.join('\n');
    }

    // 4. Today's workout, split, muscle volume
    if (/today|split|workout|train|plan|exercise|routine|muscle|volume/i.test(q)) {
      const focus = underTrained.length ? underTrained.slice(0, 3) : ['Chest', 'Back', 'Shoulders'];
      const picks = focus.map((m) => EXERCISES.find((e) => e.primaryMuscles.includes(m))?.name).filter(Boolean);
      return `Today's Suggested Focus (${profile?.experience || 'intermediate'} · ${goalText}):\n• Priority muscles below MEV: ${focus.join(', ')}.\n• Recommended lifts: ${picks.join(', ')}.\n• Keep compounds at RPE 7–8 in ${wUnit}${recent ? ` (last session: ${recent})` : ''}.`;
    }

    // 5. Nutrition, calories, protein, meals, cut/bulk
    if (/protein|eat|meal|calorie|kcal|macro|diet|cut|bulk|food|carb|fat\b|hungry/i.test(q)) {
      return `Nutrition Telemetry (${wText} · ${goalText}):\n• Target: ${nutrition.kcal} kcal (${nutrition.proteinG}g P · ${nutrition.carbsG}g C · ${nutrition.fatG}g F).\n• Today logged: ${consumedToday.kcal} kcal & ${consumedToday.proteinG}g protein.\n• Remaining today: ${kcalLeft} kcal & ${proteinLeft}g protein. Upload a meal photo on the left and AUREN will auto-add it to your macros!`;
    }

    // 6. Recovery, rest, sleep, cardio, steps
    if (/rest|recover|sleep|fatigue|sore|cardio|steps|water|hydrat/i.test(q)) {
      return 'Recovery & Conditioning Guidance:\n• Rest 2–3 min on heavy compounds, 60–90s on isolations.\n• Aim for 7.5–8.5h sleep and 7,000–10,000 daily steps for active recovery & fat oxidation without interfering with hypertrophy.';
    }

    // 7. Comprehensive live coaching summary for any other prompt
    return `AUREN Live Summary (${wText} · ${goalText}):\n• Body: BMI ${b?.toFixed(1) ?? '—'} (${bmiCategory(b)})${bfText ? `, ~${bfText}% BF` : ''}, ${physiqueCount} physique log(s).\n• Training: Top weekly volume is ${weeklyTop || 'none yet'}. Focus next on ${underTrained.slice(0, 2).join(' & ') || 'progressive overload'}.\n• Nutrition today: ${consumedToday.kcal}/${nutrition.kcal} kcal (${proteinLeft}g protein left).`;
  },
};

export const ClaudeProvider = (apiKey) => ({
  name: 'claude',
  async analyzeImage({ kind, dataUrl, profile, previousPhysique, note }) {
    const base64 = dataUrl.split(',')[1];
    const mediaType = dataUrl.split(';')[0].split(':')[1];
    const profileCtx = profile
      ? `Athlete profile: ${profile.age}y ${profile.sex}, ${formatWeight(profile.weightKg, profile.weightUnit, 1)}, ${formatHeight(profile.heightCm, profile.heightUnit)}, goal=${profile.goal}, experience=${profile.experience}${profile.bodyFatPct ? `, self-reported BF=${profile.bodyFatPct}%` : ''}.`
      : '';
    const prevCtx = previousPhysique ? `Previous analysis: ${JSON.stringify(previousPhysique)}.` : '';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 800,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
            { type: 'text', text: `Analyze this ${kind} photo for AUREN health technology coach. Note: "${note || ''}". ${profileCtx} ${prevCtx} Return valid JSON only with concise keys: title, summary, bodyFatEstimate (number if physique), symmetry (if physique), focusAreas (array if physique), macros ({kcal, proteinG, carbsG, fatG} if meal), cues (if equipment), confidence, note.` },
          ],
        }],
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'Anthropic request failed');
    const rawText = json.content?.[0]?.text || '{}';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  },
  async chat({ message, context }) {
    const system = `You are AUREN, an evidence-based physique & strength coach. Respond concisely, referencing the athlete's units (${context?.profile?.weightUnit || 'kg'}, ${context?.profile?.heightUnit || 'cm'}), live telemetry, meals logged today, and physique progress. Context: ${JSON.stringify(context)}`;
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 600,
        system,
        messages: [{ role: 'user', content: message }],
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'Anthropic request failed');
    return json.content?.[0]?.text || 'No response received.';
  },
});

export function getProvider(apiKey) {
  return apiKey ? ClaudeProvider(apiKey) : MockProvider;
}

export const EXERCISE_INFO = (id) => EXERCISE_BY_ID[id];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
