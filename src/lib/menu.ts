import { CATEGORY_ORDER, FOODS, formatQty, type Category } from "../data/foods";
import { RECIPES, methodFor, recipeById, type MealType, type Method, type Recipe } from "../data/recipes";
import type { Profile } from "./types";

export type SlotKey = "desayuno" | "media" | "comida" | "merienda" | "cena";

export const SLOT_LABEL: Record<SlotKey, string> = {
  desayuno: "Desayuno",
  media: "Media mañana",
  comida: "Comida",
  merienda: "Merienda",
  cena: "Cena",
};

const SLOT_MEAL: Record<SlotKey, MealType> = {
  desayuno: "desayuno",
  media: "snack",
  comida: "comida",
  merienda: "snack",
  cena: "cena",
};

export const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export function slotsFor(meals: 3 | 4 | 5): SlotKey[] {
  if (meals === 3) return ["desayuno", "comida", "cena"];
  if (meals === 4) return ["desayuno", "comida", "merienda", "cena"];
  return ["desayuno", "media", "comida", "merienda", "cena"];
}

// ───────── Calorías orientativas ─────────

export function calorieTarget(p: Profile): { kcal: number; bmr: number; tdee: number } {
  // Mifflin-St Jeor (fórmula femenina; la primera versión de la app es para mujeres)
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age - 161;
  const tdee = bmr * (1.3 + 0.05 * p.daysPerWeek);
  let kcal = tdee;
  if (p.goal === "lose") kcal = Math.max(tdee * 0.85, 1200); // déficit suave y suelo mínimo
  if (p.goal === "strength") kcal = tdee * 1.03;
  kcal = Math.round(kcal / 50) * 50;
  return { kcal, bmr: Math.round(bmr), tdee: Math.round(tdee) };
}

// ───────── Filtros ─────────

function matchesProfile(r: Recipe, p: Profile): Method | null {
  if (r.allergens.some((a) => p.allergies.includes(a))) return null;
  if (p.diet === "vegetarian" && !r.vegetarian) return null;
  const dislikes = p.dislikes
    .toLowerCase()
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  if (dislikes.length) {
    const hits = (d: string, key: string) => {
      const f = FOODS[key];
      const n = f.name.toLowerCase();
      if (n.includes(d) || (n.split(" ")[0].length >= 4 && d.includes(n.split(" ")[0]))) return true;
      if (d.includes("pescado") && (f.animal === "fish" || f.animal === "shellfish")) return true;
      if (d.includes("marisco") && f.animal === "shellfish") return true;
      if (d.includes("carne") && f.animal === "meat") return true;
      if (d.includes("legumbre") && (key === "lentejas" || key === "garbanzos")) return true;
      if (d.includes("lácteo") || d.includes("lacteo")) return (f.allergens ?? []).includes("lactose");
      return false;
    };
    if (dislikes.some((d) => r.ingredients.some(([k]) => hits(d, k)))) return null;
  }
  const method = methodFor(r, p.appliances);
  if (!method || method.minutes > p.cookMinutes) return null;
  return method;
}

export function candidatesFor(slot: SlotKey, p: Profile): Recipe[] {
  const meal = SLOT_MEAL[slot];
  return RECIPES.filter((r) => r.meal === meal && matchesProfile(r, p));
}

export function methodOf(r: Recipe, p: Profile): Method {
  return methodFor(r, p.appliances) ?? { minutes: r.minutes, steps: r.steps, viaAirfryer: false };
}

// ───────── Semana ─────────

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type PlannedMeal = { slot: SlotKey; recipeId: string | null };
export type DayPlan = { meals: PlannedMeal[]; factor: number; kcal: number };
export type WeekPlan = { days: DayPlan[]; target: number; missing: SlotKey[] };

export function buildWeek(p: Profile, seed: number, swaps: Record<string, string>): WeekPlan {
  const { kcal: target } = calorieTarget(p);
  const rand = mulberry32(seed * 9973 + 17);
  const slots = slotsFor(p.meals);
  const uses: Record<string, number> = {};
  const missing = new Set<SlotKey>();

  const days: DayPlan[] = DAY_NAMES.map((_, d) => {
    const meals: PlannedMeal[] = slots.map((slot) => {
      const swapId = swaps[`${d}-${slot}`];
      const swapped = swapId ? recipeById(swapId) : undefined;
      if (swapped && matchesProfile(swapped, p)) {
        uses[swapped.id] = (uses[swapped.id] ?? 0) + 1;
        return { slot, recipeId: swapped.id };
      }
      const cands = candidatesFor(slot, p);
      if (!cands.length) {
        missing.add(slot);
        return { slot, recipeId: null };
      }
      const best = cands
        .map((r) => ({ r, k: (uses[r.id] ?? 0) + rand() * 0.9 }))
        .sort((a, b) => a.k - b.k)[0].r;
      uses[best.id] = (uses[best.id] ?? 0) + 1;
      return { slot, recipeId: best.id };
    });
    const base = meals.reduce((s, m) => s + (m.recipeId ? recipeById(m.recipeId)!.kcal : 0), 0);
    const factor = base ? Math.min(1.5, Math.max(0.75, Math.round((target / base) * 20) / 20)) : 1;
    return { meals, factor, kcal: Math.round(base * factor) };
  });
  return { days, target, missing: [...missing] };
}

// Siguiente receta posible para un hueco (para el botón "Cambiar plato").
export function nextCandidate(slot: SlotKey, currentId: string | null, p: Profile): string | null {
  const cands = candidatesFor(slot, p);
  if (!cands.length) return null;
  const i = cands.findIndex((r) => r.id === currentId);
  return cands[(i + 1) % cands.length].id;
}

// ───────── Lista de la compra ─────────

export type ShopItem = { key: string; name: string; qty: string };
export type ShopGroup = { category: Category; items: ShopItem[] };

export function shoppingList(week: WeekPlan, p: Profile): ShopGroup[] {
  const totals: Record<string, number> = {};
  for (const day of week.days) {
    for (const m of day.meals) {
      if (!m.recipeId) continue;
      const r = recipeById(m.recipeId)!;
      for (const [key, amount] of r.ingredients) {
        totals[key] = (totals[key] ?? 0) + amount * day.factor * p.people;
      }
    }
  }
  const groups: ShopGroup[] = CATEGORY_ORDER.map((category) => ({ category, items: [] }));
  for (const [key, amount] of Object.entries(totals)) {
    const food = FOODS[key];
    const g = groups.find((x) => x.category === food.cat)!;
    g.items.push({ key, name: food.name, qty: formatQty(key, amount, true) });
  }
  for (const g of groups) g.items.sort((a, b) => a.name.localeCompare(b.name, "es"));
  return groups.filter((g) => g.items.length);
}

export function scaledIngredients(r: Recipe, factor: number, people: number) {
  return r.ingredients.map(([key, amount]) => ({
    key,
    name: FOODS[key].name,
    qty: formatQty(key, amount * factor * people),
  }));
}
