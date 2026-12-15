const PREFIX = 'gymos.v1.';

export function personalizedNutrition(profile) {
  if (!profile || !profile.weightKg || !profile.heightCm || !profile.age) {
    return { kcal: 2400, proteinG: 170, carbsG: 260, fatG: 75 };
  }
  const s = profile.sex === 'female' ? -161 : 5;
  const bmr = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + s;
  const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725, athlete: 1.85 }[profile.activity] ?? 1.55;
  const tdee = bmr * mult;
  const delta = { fatloss: -450, recomp: -150, muscle: 250, strength: 150 }[profile.goal] ?? 0;
  const kcal = Math.max(1300, Math.round((tdee + delta) / 10) * 10);
  const proteinMult = profile.goal === 'fatloss' ? 2.1 : 1.9;
  const proteinG = Math.round(profile.weightKg * proteinMult);
  const fatG = Math.max(45, Math.round((kcal * 0.26) / 9));
  const carbsG = Math.max(80, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { kcal, proteinG, carbsG, fatG };
}

const empty = (profile) => ({
  workouts: [],
  photos: [],
  weightLogs: profile?.weightKg
    ? [{ id: 'init', date: new Date().toISOString().slice(0, 10), weightKg: profile.weightKg, bodyFatPct: profile.bodyFatPct ?? null }]
    : [],
  nutrition: personalizedNutrition(profile),
  meals: [],
  chat: [],
  settings: { apiKey: '', restSeconds: 150 },
});

const storageKey = (username) => `${PREFIX}${username || 'guest'}`;

export function loadState(username, profile) {
  try {
    const raw = localStorage.getItem(storageKey(username));
    const base = empty(profile);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      nutrition: { ...base.nutrition, ...(parsed.nutrition || {}) },
    };
  } catch {
    return empty(profile);
  }
}

export function saveState(username, state) {
  try {
    localStorage.setItem(storageKey(username), JSON.stringify(state));
  } catch {
    /* quota or private mode */
  }
}

export function clearUserState(username) {
  try {
    localStorage.removeItem(storageKey(username));
  } catch {
    /* ignore */
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
