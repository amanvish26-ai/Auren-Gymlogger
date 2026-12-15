// Local multi-user account store with Web Crypto SHA-256 + pure-JS fallback
// so Sign In / Create Account works in every browser & origin context.

const ACCOUNTS_KEY = 'gymos.accounts.v1';
const SESSION_KEY = 'gymos.session.v1';

let memoryAccounts = {};
let memorySession = null;

function fallbackHash(str) {
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'fb-' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

async function hashPassword(text) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* fallback below */
  }
  return fallbackHash(text);
}

function readAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? { ...memoryAccounts, ...JSON.parse(raw) } : { ...memoryAccounts };
  } catch {
    return { ...memoryAccounts };
  }
}

function writeAccounts(accounts) {
  memoryAccounts = accounts;
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    /* ignore storage quota/privacy restrictions */
  }
}

function setSession(username) {
  memorySession = username;
  try {
    if (username) localStorage.setItem(SESSION_KEY, username);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function getSession() {
  try {
    return localStorage.getItem(SESSION_KEY) || memorySession;
  } catch {
    return memorySession;
  }
}

export const normalizeUsername = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, '_');

export async function signUp(username, password) {
  const key = normalizeUsername(username);
  if (!key || key.length < 2 || key.length > 24 || !/^[a-z0-9._-]+$/.test(key)) {
    throw new Error('Username must be 2–24 characters (letters, numbers, ., _, or -).');
  }
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }
  const accounts = readAccounts();
  if (accounts[key]) {
    throw new Error('That username already exists — switch to Sign In or pick another.');
  }
  const passwordHash = await hashPassword(password);
  const account = {
    username: key,
    displayName: String(username || '').trim() || key,
    passwordHash,
    profile: null,
    createdAt: Date.now(),
  };
  accounts[key] = account;
  writeAccounts(accounts);
  setSession(key);
  return account;
}

export async function signIn(username, password) {
  const key = normalizeUsername(username);
  if (!key || !password) {
    throw new Error('Enter your username and password.');
  }
  const accounts = readAccounts();
  const acct = accounts[key];
  if (!acct) {
    throw new Error(`No account found for "${key}". Use Create Account to register first.`);
  }
  const hashed = await hashPassword(password);
  if (acct.passwordHash !== hashed) {
    throw new Error('Incorrect password. Please try again.');
  }
  setSession(key);
  return acct;
}

export async function signInDemo() {
  const accounts = readAccounts();
  const demoKey = 'demo_athlete';
  if (!accounts[demoKey]) {
    accounts[demoKey] = {
      username: demoKey,
      displayName: 'Demo Athlete',
      passwordHash: await hashPassword('demo1234'),
      profile: {
        age: 26,
        sex: 'male',
        weightKg: 78,
        heightCm: 179,
        bodyFatPct: 14.5,
        weightUnit: 'kg',
        heightUnit: 'cm',
        activity: 'moderate',
        goal: 'recomp',
        experience: 'intermediate',
        updatedAt: Date.now(),
      },
      createdAt: Date.now(),
    };
    writeAccounts(accounts);
  }
  setSession(demoKey);
  return accounts[demoKey];
}

export function signOut() {
  setSession(null);
}

export function currentUser() {
  const key = getSession();
  return key ? readAccounts()[key] ?? null : null;
}

export function saveProfile(username, profile) {
  const accounts = readAccounts();
  if (!accounts[username]) return;
  accounts[username] = { ...accounts[username], profile };
  writeAccounts(accounts);
}
