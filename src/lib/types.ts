export type Goal = "lose" | "tone" | "strength" | "energy";
export type Zone = "legs" | "glutes" | "arms" | "abdomen" | "full";
export type Level = "beginner" | "regular";
export type Limit = "knees" | "back" | "shoulders" | "other";
export type Gear = "bottles" | "jug" | "backpack" | "none";
export type Allergen = "gluten" | "lactose" | "egg" | "nuts" | "fish" | "shellfish" | "soy";
export type Appliance = "airfryer" | "oven" | "microwave";

export type Profile = {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  pregnantOrNursing: boolean;
  medical: boolean; // condición médica, medicación o trastorno alimentario
  goal: Goal;
  zones: Zone[];
  level: Level;
  daysPerWeek: 2 | 3 | 4 | 5;
  minutes: 10 | 20 | 30;
  limits: Limit[];
  gear: Gear[];
  allergies: Allergen[];
  diet: "any" | "vegetarian";
  dislikes: string;
  meals: 3 | 4 | 5;
  appliances: Appliance[];
  cookMinutes: 10 | 20 | 30;
  people: number;
  acceptedAt: string;
};

export type HistoryEntry = {
  date: string; // AAAA-MM-DD
  title: string;
  minutes: number;
  results: { id: string; done: number; unit: "reps" | "seg" }[];
};

export type Settings = {
  voice: boolean;
  skeleton: boolean;
  tuning: boolean;
  frontCamera: boolean;
};

export type AppState = {
  profile: Profile | null;
  history: HistoryEntry[];
  settings: Settings;
  menu: { seed: number; swaps: Record<string, string> };
  shopChecked: Record<string, boolean>;
};
