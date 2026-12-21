import type { Allergen } from "../lib/types";

export type Category = "Frutas y verduras" | "Carne y pescado" | "Lácteos y huevos" | "Pan y cereales" | "Despensa";

export type Food = {
  name: string;
  unit: "g" | "ml" | "ud" | "cda" | "cdta";
  kcal: number; // por unidad
  protein: number; // gramos por unidad
  cat: Category;
  allergens?: Allergen[];
  animal?: "meat" | "fish" | "shellfish"; // no apto para vegetarianas
};

// Valores aproximados por unidad (g, ml, ud, cucharada, cucharadita).
// Pendientes de revisión por un dietista-nutricionista.
export const FOODS: Record<string, Food> = {
  avena: { name: "Copos de avena", unit: "g", kcal: 3.8, protein: 0.13, cat: "Despensa", allergens: ["gluten"] },
  leche: { name: "Leche semidesnatada", unit: "ml", kcal: 0.46, protein: 0.033, cat: "Lácteos y huevos", allergens: ["lactose"] },
  platano: { name: "Plátanos", unit: "ud", kcal: 105, protein: 1.3, cat: "Frutas y verduras" },
  yogur: { name: "Yogur natural", unit: "g", kcal: 0.6, protein: 0.035, cat: "Lácteos y huevos", allergens: ["lactose"] },
  yogurGriego: { name: "Yogur griego natural", unit: "g", kcal: 0.97, protein: 0.09, cat: "Lácteos y huevos", allergens: ["lactose"] },
  fresas: { name: "Fresas", unit: "g", kcal: 0.32, protein: 0.007, cat: "Frutas y verduras" },
  nueces: { name: "Nueces", unit: "g", kcal: 6.5, protein: 0.15, cat: "Despensa", allergens: ["nuts"] },
  almendras: { name: "Almendras", unit: "g", kcal: 6, protein: 0.21, cat: "Despensa", allergens: ["nuts"] },
  miel: { name: "Miel", unit: "cdta", kcal: 21, protein: 0, cat: "Despensa" },
  aguacate: { name: "Aguacate", unit: "g", kcal: 1.6, protein: 0.02, cat: "Frutas y verduras" },
  huevo: { name: "Huevos", unit: "ud", kcal: 90, protein: 8, cat: "Lácteos y huevos", allergens: ["egg"] },
  pan: { name: "Pan integral (rebanadas)", unit: "ud", kcal: 75, protein: 2.7, cat: "Pan y cereales", allergens: ["gluten"] },
  tomate: { name: "Tomate", unit: "g", kcal: 0.18, protein: 0.009, cat: "Frutas y verduras" },
  espinacas: { name: "Espinacas", unit: "g", kcal: 0.23, protein: 0.029, cat: "Frutas y verduras" },
  aceite: { name: "Aceite de oliva", unit: "cda", kcal: 80, protein: 0, cat: "Despensa" },
  quesoFresco: { name: "Queso fresco", unit: "g", kcal: 1.75, protein: 0.12, cat: "Lácteos y huevos", allergens: ["lactose"] },
  pavo: { name: "Pechuga de pavo en lonchas", unit: "g", kcal: 1, protein: 0.2, cat: "Carne y pescado", animal: "meat" },
  naranja: { name: "Naranjas", unit: "ud", kcal: 85, protein: 1.5, cat: "Frutas y verduras" },
  cacahuete: { name: "Crema de cacahuete", unit: "g", kcal: 6, protein: 0.25, cat: "Despensa", allergens: ["nuts"] },
  pollo: { name: "Pechuga de pollo", unit: "g", kcal: 1.1, protein: 0.22, cat: "Carne y pescado", animal: "meat" },
  arroz: { name: "Arroz integral", unit: "g", kcal: 3.57, protein: 0.075, cat: "Despensa" },
  brocoli: { name: "Brócoli", unit: "g", kcal: 0.34, protein: 0.028, cat: "Frutas y verduras" },
  atun: { name: "Latas de atún al natural", unit: "ud", kcal: 70, protein: 17, cat: "Despensa", allergens: ["fish"], animal: "fish" },
  garbanzos: { name: "Garbanzos cocidos", unit: "g", kcal: 1.64, protein: 0.088, cat: "Despensa" },
  ensalada: { name: "Ensalada mixta", unit: "g", kcal: 0.17, protein: 0.012, cat: "Frutas y verduras" },
  wrap: { name: "Wraps integrales", unit: "ud", kcal: 170, protein: 5, cat: "Pan y cereales", allergens: ["gluten"] },
  pimiento: { name: "Pimiento", unit: "g", kcal: 0.25, protein: 0.01, cat: "Frutas y verduras" },
  hummus: { name: "Hummus", unit: "g", kcal: 2.5, protein: 0.08, cat: "Despensa" },
  pasta: { name: "Pasta integral", unit: "g", kcal: 3.5, protein: 0.13, cat: "Pan y cereales", allergens: ["gluten"] },
  tomateTriturado: { name: "Tomate triturado", unit: "g", kcal: 0.25, protein: 0.012, cat: "Despensa" },
  cebolla: { name: "Cebolla", unit: "g", kcal: 0.4, protein: 0.011, cat: "Frutas y verduras" },
  lentejas: { name: "Lentejas cocidas", unit: "g", kcal: 1.16, protein: 0.09, cat: "Despensa" },
  zanahoria: { name: "Zanahoria", unit: "g", kcal: 0.41, protein: 0.009, cat: "Frutas y verduras" },
  patata: { name: "Patata", unit: "g", kcal: 0.77, protein: 0.02, cat: "Frutas y verduras" },
  salmon: { name: "Salmón", unit: "g", kcal: 2.08, protein: 0.2, cat: "Carne y pescado", allergens: ["fish"], animal: "fish" },
  boniato: { name: "Boniato", unit: "g", kcal: 0.86, protein: 0.016, cat: "Frutas y verduras" },
  quinoa: { name: "Quinoa", unit: "g", kcal: 3.68, protein: 0.14, cat: "Despensa" },
  tofu: { name: "Tofu firme", unit: "g", kcal: 0.76, protein: 0.08, cat: "Despensa", allergens: ["soy"] },
  champi: { name: "Champiñones", unit: "g", kcal: 0.22, protein: 0.03, cat: "Frutas y verduras" },
  calabacin: { name: "Calabacín", unit: "g", kcal: 0.17, protein: 0.012, cat: "Frutas y verduras" },
  merluza: { name: "Merluza", unit: "g", kcal: 0.8, protein: 0.17, cat: "Carne y pescado", allergens: ["fish"], animal: "fish" },
  gambas: { name: "Gambas peladas", unit: "g", kcal: 0.85, protein: 0.2, cat: "Carne y pescado", allergens: ["shellfish"], animal: "shellfish" },
  ternera: { name: "Ternera picada magra", unit: "g", kcal: 1.37, protein: 0.2, cat: "Carne y pescado", animal: "meat" },
  pepino: { name: "Pepino", unit: "g", kcal: 0.15, protein: 0.007, cat: "Frutas y verduras" },
  manzana: { name: "Manzanas", unit: "ud", kcal: 90, protein: 0.5, cat: "Frutas y verduras" },
};

export const CATEGORY_ORDER: Category[] = ["Frutas y verduras", "Carne y pescado", "Lácteos y huevos", "Pan y cereales", "Despensa"];

const FRACTIONS: Record<number, string> = { 0.5: "½", 1.5: "1½", 2.5: "2½", 3.5: "3½" };

export function formatQty(key: string, amount: number, wholeUnits = false): string {
  const f = FOODS[key];
  if (!f) return String(amount);
  if (f.unit === "g") {
    if (amount >= 1000) return `${trim((amount / 1000).toFixed(2))} kg`;
    return `${Math.max(5, Math.round(amount / 5) * 5)} g`;
  }
  if (f.unit === "ml") {
    if (amount >= 1000) return `${trim((amount / 1000).toFixed(2))} l`;
    return `${Math.max(5, Math.round(amount / 5) * 5)} ml`;
  }
  const half = wholeUnits ? Math.max(1, Math.ceil(amount - 0.001)) : Math.max(0.5, Math.round(amount * 2) / 2);
  const n = Number.isInteger(half) ? String(half) : FRACTIONS[half] ?? String(half);
  const unitLabel = f.unit === "ud" ? "" : f.unit === "cda" ? " cda." : " cdta.";
  return `${n}${unitLabel}`;
}

const trim = (s: string) => s.replace(/\.?0+$/, "");
