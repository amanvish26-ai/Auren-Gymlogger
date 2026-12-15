// Unit handling. All values are stored canonically in metric (kg, cm).
// The UI converts to the user's preferred units on display and input.

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

export const WEIGHT_UNITS = ['kg', 'lb'];
export const HEIGHT_UNITS = ['cm', 'ft'];

export const kgToLb = (kg) => kg / KG_PER_LB;
export const lbToKg = (lb) => lb * KG_PER_LB;

export const cmToTotalIn = (cm) => cm / CM_PER_IN;
export const totalInToCm = (inches) => inches * CM_PER_IN;

// Format a canonical kg value in the chosen unit.
export function formatWeight(kg, unit = 'kg', digits = 1) {
  if (kg == null || Number.isNaN(kg)) return '—';
  const v = unit === 'lb' ? kgToLb(kg) : kg;
  return `${v.toFixed(digits)} ${unit}`;
}

// Format a canonical cm value as cm or ft/in.
export function formatHeight(cm, unit = 'cm') {
  if (cm == null || Number.isNaN(cm)) return '—';
  if (unit === 'ft') {
    const totalIn = Math.round(cmToTotalIn(cm));
    return `${Math.floor(totalIn / 12)}′ ${totalIn % 12}″`;
  }
  return `${Math.round(cm)} cm`;
}

// Convert a numeric input in the user's unit into canonical kg.
export function weightInputToKg(value, unit) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return unit === 'lb' ? lbToKg(n) : n;
}

// Height input: either cm (single value) or feet + inches.
export function heightInputToCm({ unit, cm, ft, inches }) {
  if (unit === 'cm') {
    const n = Number(cm);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const f = Number(ft);
  const i = Number(inches || 0);
  if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(i) || i < 0 || i >= 12) return null;
  return totalInToCm(f * 12 + i);
}

// Split canonical cm into ft/in for editing forms.
export function cmToFtIn(cm) {
  const totalIn = Math.round(cmToTotalIn(cm));
  return { ft: Math.floor(totalIn / 12), inches: totalIn % 12 };
}

export function bmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(value) {
  if (value == null) return '—';
  if (value < 18.5) return 'Under';
  if (value < 25) return 'Healthy';
  if (value < 30) return 'Over';
  return 'High';
}
