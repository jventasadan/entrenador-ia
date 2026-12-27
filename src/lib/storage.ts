import type { AppState } from "./types";

const BASE_KEY = "entrenador-ia:v1";
let KEY = BASE_KEY;

/** Con cuenta, los datos locales se guardan por usuario (así dos personas en el mismo móvil no se mezclan). */
export function setStorageUser(userId: string | null) {
  KEY = userId ? `${BASE_KEY}:${userId}` : BASE_KEY;
}

export const hasLocalState = () => {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};

export const defaultState = (): AppState => ({
  profile: null,
  history: [],
  settings: { voice: true, skeleton: true, tuning: false, frontCamera: true },
  menu: { seed: 1, swaps: {} },
  shopChecked: {},
});

export function loadState(): AppState {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      ...base,
      ...saved,
      settings: { ...base.settings, ...(saved.settings ?? {}) },
      menu: { ...base.menu, ...(saved.menu ?? {}) },
    };
  } catch {
    return base;
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento: la app sigue funcionando sin guardar */
  }
}

export function clearState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}

export const todayISO = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
