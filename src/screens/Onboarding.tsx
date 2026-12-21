import { useState } from "react";
import { CoachAvatar, COACH_NAME } from "../components/Coach";
import { Chips, Field, MultiChips } from "../components/ui";
import { GENERAL_DISCLAIMER, MIN_AGE } from "../lib/safety";
import type { Allergen, Appliance, Gear, Goal, Level, Limit, Profile, Zone } from "../lib/types";

type Draft = {
  name: string;
  age: string;
  height: string;
  weight: string;
  pregnant: boolean | null;
  medical: boolean | null;
  goal: Goal;
  zones: Zone[];
  level: Level;
  days: 2 | 3 | 4 | 5;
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
  accepted: boolean;
};

const fromProfile = (p: Profile | null): Draft => ({
  name: p?.name ?? "",
  age: p ? String(p.age) : "",
  height: p ? String(p.heightCm) : "",
  weight: p ? String(p.weightKg) : "",
  pregnant: p ? p.pregnantOrNursing : null,
  medical: p ? p.medical : null,
  goal: p?.goal ?? "tone",
  zones: p?.zones ?? [],
  level: p?.level ?? "beginner",
  days: p?.daysPerWeek ?? 3,
  minutes: p?.minutes ?? 20,
  limits: p?.limits ?? [],
  gear: p?.gear ?? ["bottles"],
  allergies: p?.allergies ?? [],
  diet: p?.diet ?? "any",
  dislikes: p?.dislikes ?? "",
  meals: p?.meals ?? 3,
  appliances: p?.appliances ?? [],
  cookMinutes: p?.cookMinutes ?? 20,
  people: p?.people ?? 1,
  accepted: false,
});

const STEPS = 8;
const num = (s: string) => Number(s.replace(",", "."));

export default function Onboarding({ initial, onDone, onCancel }: { initial: Profile | null; onDone: (p: Profile) => void; onCancel?: () => void }) {
  const [step, setStep] = useState(initial ? 1 : 0);
  const [d, setD] = useState<Draft>(() => fromProfile(initial));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const age = num(d.age), height = num(d.height), weight = num(d.weight);
  const underage = d.age !== "" && age < MIN_AGE;

  let error = "";
  let valid = true;
  if (step === 1) {
    if (!d.name.trim()) { valid = false; }
    else if (!(age >= 1 && age <= 100)) { valid = false; }
    else if (underage) { valid = false; error = `Esta app es solo para mayores de ${MIN_AGE} años.`; }
    else if (!(height >= 120 && height <= 220) || !(weight >= 35 && weight <= 200)) { valid = false; }
  }
  if (step === 2) valid = d.pregnant !== null && d.medical !== null;
  if (step === 3) valid = d.zones.length > 0;
  if (step === 7) valid = d.accepted;

  const finish = () => {
    onDone({
      name: d.name.trim(),
      age,
      heightCm: height,
      weightKg: weight,
      pregnantOrNursing: !!d.pregnant,
      medical: !!d.medical,
      goal: d.goal,
      zones: d.zones,
      level: d.level,
      daysPerWeek: d.days,
      minutes: d.minutes,
      limits: d.limits,
      gear: d.gear.length ? d.gear : ["none"],
      allergies: d.allergies,
      diet: d.diet,
      dislikes: d.dislikes.trim(),
      meals: d.meals,
      appliances: d.appliances,
      cookMinutes: d.cookMinutes,
      people: d.people,
      acceptedAt: new Date().toISOString(),
    });
  };

  const next = () => (step === STEPS - 1 ? finish() : setStep(step + 1));

  return (
    <main className="ob">
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS - 1} aria-valuenow={step}>
        <div style={{ width: `${(step / (STEPS - 1)) * 100}%` }} />
      </div>

      {step === 0 && (
        <>
          <div style={{ width: "68%", aspectRatio: "1", margin: "22px auto 0", borderRadius: 32, overflow: "hidden" }}><CoachAvatar /></div>
          <h1>Hola, soy {COACH_NAME}, tu entrenador</h1>
          <p className="lead">Te veo entrenar con la cámara, te corrijo la técnica y te animo. Además te preparo un menú semanal sencillo. Primero, unas preguntas rápidas (2 o 3 minutos).</p>
          <div className="notice info" style={{ marginBottom: 12 }}>
            {COACH_NAME} es un entrenador creado con inteligencia artificial, no una persona real.
          </div>
          <div className="notice info">
            Tu cámara se procesa en tu móvil: el vídeo no se envía ni se guarda en ningún sitio. Tus datos se quedan en tu dispositivo.
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h1>Sobre ti</h1>
          <p className="lead">Con esto ajusto el entrenamiento y las raciones.</p>
          <Field label="¿Cómo te llamas?">
            <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="given-name" />
          </Field>
          <div className="two">
            <Field label="Edad"><input className="input" inputMode="numeric" value={d.age} onChange={(e) => set("age", e.target.value)} /></Field>
            <Field label="Altura (cm)"><input className="input" inputMode="numeric" value={d.height} onChange={(e) => set("height", e.target.value)} /></Field>
            <Field label="Peso (kg)"><input className="input" inputMode="decimal" value={d.weight} onChange={(e) => set("weight", e.target.value)} /></Field>
          </div>
          {error && <p className="error">{error}</p>}
        </>
      )}

      {step === 2 && (
        <>
          <h1>Tu salud</h1>
          <p className="lead">Son dos preguntas de seguridad. Tus respuestas no se comparten con nadie.</p>
          <Field label="¿Estás embarazada o en periodo de lactancia?">
            <Chips label="Embarazo o lactancia" value={d.pregnant === null ? "" : d.pregnant ? "si" : "no"} onChange={(v) => set("pregnant", v === "si")} options={[{ value: "no", label: "No" }, { value: "si", label: "Sí" }]} />
          </Field>
          <Field label="¿Tienes alguna condición médica, tomas medicación que afecte a la alimentación o al ejercicio, o has tenido un trastorno de la conducta alimentaria?">
            <Chips label="Condición médica" value={d.medical === null ? "" : d.medical ? "si" : "no"} onChange={(v) => set("medical", v === "si")} options={[{ value: "no", label: "No" }, { value: "si", label: "Sí" }]} />
          </Field>
          {(d.pregnant || d.medical) && (
            <p className="notice">En estos casos no te daré un menú automático y te recomiendo consultar con tu médico antes de entrenar. Puedes usar el resto de la app.</p>
          )}
        </>
      )}

      {step === 3 && (
        <>
          <h1>Tu objetivo</h1>
          <Field label="¿Qué quieres conseguir?">
            <Chips<Goal> label="Objetivo" value={d.goal} onChange={(v) => set("goal", v)} options={[
              { value: "lose", label: "Bajar de peso" },
              { value: "tone", label: "Tonificar" },
              { value: "strength", label: "Ganar fuerza" },
              { value: "energy", label: "Tener más energía" },
            ]} />
            {d.goal === "lose" && <p className="hint">Buscaremos un ritmo suave y sostenible, sin dietas agresivas.</p>}
          </Field>
          <Field label="¿Qué zonas quieres trabajar?" hint="Puedes elegir varias.">
            <MultiChips<Zone> label="Zonas" value={d.zones} onChange={(v) => set("zones", v)} options={[
              { value: "legs", label: "Piernas" },
              { value: "glutes", label: "Glúteos" },
              { value: "arms", label: "Brazos y espalda" },
              { value: "abdomen", label: "Abdomen" },
              { value: "full", label: "Todo el cuerpo" },
            ]} />
          </Field>
        </>
      )}

      {step === 4 && (
        <>
          <h1>Tu tiempo y tu cuerpo</h1>
          <Field label="¿Haces ejercicio habitualmente?">
            <Chips<Level> label="Nivel" value={d.level} onChange={(v) => set("level", v)} options={[{ value: "beginner", label: "Estoy empezando" }, { value: "regular", label: "Algo de experiencia" }]} />
          </Field>
          <Field label="¿Cuántos días por semana?">
            <Chips<number> label="Días por semana" value={d.days} onChange={(v) => set("days", v as Draft["days"])} options={[2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))} />
          </Field>
          <Field label="¿Cuántos minutos por sesión?">
            <Chips<number> label="Minutos" value={d.minutes} onChange={(v) => set("minutes", v as Draft["minutes"])} options={[10, 20, 30].map((n) => ({ value: n, label: `${n} min` }))} />
          </Field>
          <Field label="¿Tienes alguna lesión o molestia?" hint="Quitaré los ejercicios que más la cargan.">
            <MultiChips<Limit> label="Lesiones" value={d.limits} onChange={(v) => set("limits", v)} options={[
              { value: "knees", label: "Rodillas" },
              { value: "back", label: "Espalda" },
              { value: "shoulders", label: "Hombros" },
              { value: "other", label: "Otra" },
            ]} />
          </Field>
          <Field label="¿Qué tienes en casa para usar como pesas?">
            <MultiChips<Gear> label="Material" value={d.gear} onChange={(v) => set("gear", v)} options={[
              { value: "bottles", label: "Botellas o cartones de 1 l" },
              { value: "jug", label: "Garrafa de 5 l" },
              { value: "backpack", label: "Mochila con libros" },
              { value: "none", label: "Nada" },
            ]} exclusive="none" />
          </Field>
        </>
      )}

      {step === 5 && (
        <>
          <h1>Tu alimentación</h1>
          <Field label="¿Tienes alguna alergia o intolerancia?">
            <MultiChips<Allergen> label="Alergias" value={d.allergies} onChange={(v) => set("allergies", v)} options={[
              { value: "gluten", label: "Gluten" },
              { value: "lactose", label: "Lactosa" },
              { value: "egg", label: "Huevo" },
              { value: "nuts", label: "Frutos secos" },
              { value: "fish", label: "Pescado" },
              { value: "shellfish", label: "Marisco" },
              { value: "soy", label: "Soja" },
            ]} />
          </Field>
          <Field label="¿Sigues algún tipo de dieta?">
            <Chips<"any" | "vegetarian"> label="Dieta" value={d.diet} onChange={(v) => set("diet", v)} options={[{ value: "any", label: "Como de todo" }, { value: "vegetarian", label: "Vegetariana" }]} />
          </Field>
          <Field label="Alimentos que no te gustan" hint="Separados por comas. Por ejemplo: pescado, legumbres, champiñones.">
            <input className="input" value={d.dislikes} onChange={(e) => set("dislikes", e.target.value)} />
          </Field>
          <Field label="¿Cuántas comidas haces al día?">
            <Chips<number> label="Comidas" value={d.meals} onChange={(v) => set("meals", v as Draft["meals"])} options={[{ value: 3, label: "3" }, { value: 4, label: "4 (con merienda)" }, { value: 5, label: "5 (con media mañana)" }]} />
          </Field>
        </>
      )}

      {step === 6 && (
        <>
          <h1>Tu cocina</h1>
          <Field label="¿Qué tienes en casa para cocinar?" hint="La sartén y el cazo los doy por hechos.">
            <MultiChips<Appliance> label="Aparatos" value={d.appliances} onChange={(v) => set("appliances", v)} options={[
              { value: "airfryer", label: "Freidora de aire" },
              { value: "oven", label: "Horno" },
              { value: "microwave", label: "Microondas" },
            ]} />
          </Field>
          <Field label="¿Cuánto tiempo tienes para cocinar?">
            <Chips<number> label="Tiempo de cocina" value={d.cookMinutes} onChange={(v) => set("cookMinutes", v as Draft["cookMinutes"])} options={[10, 20, 30].map((n) => ({ value: n, label: n === 30 ? "30 min o más" : `${n} min` }))} />
          </Field>
          <Field label="¿Para cuántas personas cocinas?" hint="Multiplico las cantidades de la lista de la compra.">
            <Chips<number> label="Personas" value={d.people} onChange={(v) => set("people", v)} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: n === 1 ? "Solo para mí" : String(n) }))} />
          </Field>
        </>
      )}

      {step === 7 && (
        <>
          <h1>Todo listo, {d.name || "bienvenida"}</h1>
          <p className="lead">Con tus respuestas preparo tu plan de {d.days} días a la semana, {d.minutes} minutos por sesión.</p>
          <div className="notice info" style={{ marginBottom: 14 }}>
            {GENERAL_DISCLAIMER} Los menús son orientativos y los valores nutricionales aproximados.
          </div>
          <label className="check">
            <input type="checkbox" checked={d.accepted} onChange={(e) => set("accepted", e.target.checked)} />
            <span>He leído el aviso y entiendo que {COACH_NAME} es una IA y que la app no sustituye a un profesional.</span>
          </label>
        </>
      )}

      <div className="ob-foot">
        <button className="btn" disabled={!valid} onClick={next}>
          {step === 0 ? "Empezar" : step === STEPS - 1 ? (initial ? "Guardar cambios" : "Crear mi plan") : "Continuar"}
        </button>
        {step > (initial ? 1 : 0) && <button className="btn ghost" onClick={() => setStep(step - 1)}>Atrás</button>}
        {initial && onCancel && step === 1 && <button className="btn ghost" onClick={onCancel}>Cancelar</button>}
      </div>
    </main>
  );
}
