import { EXERCISES, exerciseById, type Exercise } from "../data/exercises";
import type { HistoryEntry, Profile, Zone } from "./types";

export type PlannedExercise = { id: string; sets: number; reps?: number; seconds?: number };

export type Session = {
  id: string;
  title: string;
  exercises: PlannedExercise[];
  minutes: number;
};

export type Plan = { sessions: Session[]; weekdays: number[] }; // weekdays: 0 = lunes

const WEEKDAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };

export const ZONE_LABEL: Record<Zone, string> = {
  legs: "Piernas",
  glutes: "Glúteos",
  arms: "Brazos y espalda",
  abdomen: "Abdomen",
  full: "Cuerpo completo",
};

export function availableExercises(p: Profile): Exercise[] {
  const ok = EXERCISES.filter((e) => !e.avoidFor.some((l) => p.limits.includes(l)));
  return ok.length >= 3 ? ok : EXERCISES.filter((e) => e.id === "plancha" || e.id === "puente" || e.id === "deadbug" || e.id === "curl");
}

export function exerciseTarget(ex: Exercise, p: Profile): { reps?: number; seconds?: number } {
  return ex.targets[p.level];
}

function score(ex: Exercise, p: Profile): number {
  let s = 0;
  const wants = p.zones.length ? p.zones : (["full"] as Zone[]);
  for (const z of wants) {
    if (z === "full") s += 1;
    else if (ex.zones.includes(z)) s += 2;
  }
  if (ex.zones.includes("full")) s += 1;
  if (p.goal === "lose" && ex.compound) s += 1;
  if (p.goal === "strength" && ex.compound) s += 0.5;
  return s;
}

function sessionTitle(exs: Exercise[]): string {
  const counts: Partial<Record<Zone, number>> = {};
  for (const e of exs) for (const z of e.zones) if (z !== "full") counts[z] = (counts[z] ?? 0) + 1;
  const top = (Object.entries(counts) as [Zone, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([z], i) => (i ? ZONE_LABEL[z].toLowerCase() : ZONE_LABEL[z]));
  return top.length ? top.join(" y ") : "Cuerpo completo";
}

export function buildPlan(p: Profile): Plan {
  const pool = availableExercises(p);
  const nTarget = p.minutes === 10 ? 3 : p.minutes === 20 ? 6 : 8;
  const n = Math.min(pool.length, nTarget);
  const sets = Math.max(1, Math.min(4, Math.round((p.minutes - 0.6 * n) / (1.1 * n))));

  const sessions: Session[] = [];
  const uses: Record<string, number> = {};
  for (let i = 0; i < p.daysPerWeek; i++) {
    // puntuación por objetivos, penalizando lo ya usado en otras sesiones para que cada sesión sea distinta
    const ranked = pool
      .map((e, idx) => ({ e, s: score(e, p) - 1.2 * (uses[e.id] ?? 0), rot: (idx + i * 3) % pool.length }))
      .sort((a, b) => b.s - a.s || a.rot - b.rot)
      .slice(0, n)
      .map((x) => x.e);
    ranked.forEach((e) => (uses[e.id] = (uses[e.id] ?? 0) + 1));
    const ordered = [...ranked.filter((e) => !e.floor), ...ranked.filter((e) => e.floor)];
    sessions.push({
      id: `s${i + 1}`,
      title: sessionTitle(ordered),
      minutes: p.minutes,
      exercises: ordered.map((e) => ({ id: e.id, sets, ...exerciseTarget(e, p) })),
    });
  }
  return { sessions, weekdays: WEEKDAYS[p.daysPerWeek] };
}

export function singleExerciseSession(id: string, p: Profile): Session {
  const ex = exerciseById(id)!;
  return {
    id: `solo-${id}`,
    title: ex.name,
    minutes: 5,
    exercises: [{ id, sets: 2, ...exerciseTarget(ex, p) }],
  };
}

// lunes = 0
export const weekdayIndex = (d = new Date()) => (d.getDay() + 6) % 7;

export function startOfWeek(d = new Date()): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - weekdayIndex(x));
  return x;
}

export function sessionForToday(plan: Plan, d = new Date()): { session: Session; isToday: boolean } {
  const idx = plan.weekdays.indexOf(weekdayIndex(d));
  if (idx >= 0) return { session: plan.sessions[idx], isToday: true };
  // próxima sesión
  const today = weekdayIndex(d);
  const nextIdx = plan.weekdays.findIndex((w) => w > today);
  return { session: plan.sessions[nextIdx >= 0 ? nextIdx : 0], isToday: false };
}

export function sessionMinutesEstimate(s: Session): number {
  const sets = s.exercises.reduce((a, e) => a + e.sets, 0);
  return Math.round(0.6 * s.exercises.length + 1.1 * sets);
}

export function sessionsDoneThisWeek(history: HistoryEntry[], d = new Date()): number {
  const start = startOfWeek(d);
  const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const from = iso(start);
  return history.filter((h) => h.date >= from).length;
}
