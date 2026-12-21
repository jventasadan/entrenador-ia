import type { Metric } from "../lib/pose";
import type { Gear, Level, Limit, Zone } from "../lib/types";

// Valores orientativos: hay que afinarlos con pruebas reales (modo "Ajuste" en Perfil)
// y con la revisión de un profesional de Ciencias del Deporte.

export type Rule =
  | { id: string; kind: "watch"; metric: Metric; bad: "above" | "below"; value: number; phrase: string; priority: number }
  | { id: string; kind: "reach"; metric: Metric; goal: "atMost" | "atLeast"; value: number; phrase: string; priority: number };

export type Exercise = {
  id: string;
  name: string;
  summary: string;
  zones: Zone[];
  compound: boolean;
  floor: boolean;
  beta: boolean; // detección menos fiable: se avisa en pantalla
  avoidFor: Limit[];
  mode: "reps" | "hold" | "guided";
  camera: { view: "de frente" | "en diagonal" | "de lado"; note: string };
  weight: { text: (gear: Gear[]) => string | null };
  explainer: { video: string; steps: string[] };
  count?: { metric: Metric; rest: number; peak: number; beginnerPeak?: number; minFraction: number; tooShort: string };
  rules: Rule[];
  guided?: { repSeconds: number; cues: string[] };
  targets: Record<Level, { reps?: number; seconds?: number }>;
  phrases: Record<string, string[]>;
};

export const COMMON_PHRASES = {
  motivation: [
    "¡Muy bien, sigue así!",
    "¡Vas genial!",
    "¡Esa ha sido buena!",
    "¡Eso es, tú puedes!",
    "Buen ritmo, no pares.",
  ],
  last: ["¡Una más y terminas!", "¡La última, a por ella!"],
  setDone: ["¡Serie completada! Muy bien.", "¡Lo has conseguido! Buen trabajo."],
  holdHalf: ["Ya has pasado la mitad, ¡aguanta!", "Mitad hecha, respira y sigue."],
};

const bottleOrJug = (gear: Gear[], light: string, heavy: string) => {
  if (gear.includes("jug")) return heavy;
  if (gear.includes("bottles")) return light;
  if (gear.includes("backpack")) return "una mochila con unos libros";
  return null;
};

export const EXERCISES: Exercise[] = [
  {
    id: "sentadilla",
    name: "Sentadilla con peso",
    summary: "Piernas y glúteos",
    zones: ["legs", "glutes"],
    compound: true,
    floor: false,
    beta: false,
    avoidFor: ["knees"],
    mode: "reps",
    camera: { view: "en diagonal", note: "Apoya el móvil en diagonal, a unos 2 metros y a la altura de la cadera. Tienes que verte de cuerpo entero." },
    weight: { text: (g) => bottleOrJug(g, "una botella o un cartón de leche pegado al pecho", "una garrafa pegada al pecho") },
    explainer: {
      video: "videos/sentadilla.mp4",
      steps: [
        "Pon los pies a la anchura de los hombros, con las puntas algo hacia fuera.",
        "Agarra el peso con las dos manos, pegado al pecho.",
        "Baja la cadera hacia atrás, como si te sentaras en una silla.",
        "Mantén el pecho arriba, las rodillas hacia fuera y los talones en el suelo.",
        "Baja hasta que los muslos queden casi paralelos al suelo y sube empujando con los talones.",
      ],
    },
    count: { metric: "kneeAngle", rest: 170, peak: 100, beginnerPeak: 110, minFraction: 0.92, tooShort: "tooShallow" },
    rules: [
      { id: "kneesIn", kind: "watch", metric: "kneeAnkleRatio", bad: "below", value: 0.7, phrase: "kneesIn", priority: 1 },
      { id: "chestDown", kind: "watch", metric: "torsoLean", bad: "above", value: 45, phrase: "chestDown", priority: 2 },
      { id: "heelsUp", kind: "watch", metric: "heelLift", bad: "above", value: 3, phrase: "heelsUp", priority: 2 },
      { id: "weightFar", kind: "watch", metric: "wristChestDistance", bad: "above", value: 25, phrase: "weightFar", priority: 4 },
    ],
    targets: { beginner: { reps: 8 }, regular: { reps: 12 } },
    phrases: {
      tooShallow: ["Baja un poco más, tú puedes.", "Un poquito más abajo, sin prisa."],
      kneesIn: ["Empuja las rodillas hacia fuera.", "Abre un poco las rodillas."],
      chestDown: ["Pecho arriba, mira al frente.", "Sube el pecho, espalda recta."],
      heelsUp: ["Pisa fuerte con los talones.", "Reparte el peso en todo el pie."],
      weightFar: ["Pega el peso al pecho.", "Agarra el peso cerca del cuerpo."],
    },
  },
  {
    id: "zancada",
    name: "Zancada con peso",
    summary: "Piernas y glúteos",
    zones: ["legs", "glutes"],
    compound: true,
    floor: false,
    beta: false,
    avoidFor: ["knees"],
    mode: "reps",
    camera: { view: "de lado", note: "Pon el móvil de lado, a unos 2 metros y a la altura de la cadera. Deja espacio para dar el paso." },
    weight: { text: (g) => bottleOrJug(g, "una botella en cada mano", "una garrafa en cada mano, o una sola con las dos manos") },
    explainer: {
      video: "videos/zancada.mp4",
      steps: [
        "De pie, con los pies juntos y el peso en las manos, a los lados del cuerpo.",
        "Da un paso largo hacia delante.",
        "Baja la cadera en vertical hasta que las dos rodillas formen casi un ángulo recto.",
        "Mantén el tronco recto, sin inclinarte hacia delante.",
        "Empuja con el pie de delante para volver y repite cambiando de pierna.",
      ],
    },
    count: { metric: "kneeAngleMin", rest: 165, peak: 100, beginnerPeak: 112, minFraction: 0.9, tooShort: "tooShallow" },
    rules: [{ id: "leanFwd", kind: "watch", metric: "torsoLean", bad: "above", value: 25, phrase: "leanFwd", priority: 1 }],
    targets: { beginner: { reps: 8 }, regular: { reps: 12 } },
    phrases: {
      tooShallow: ["Baja un poco más la rodilla de atrás.", "Baja más, controlando el movimiento."],
      leanFwd: ["Tronco recto, pecho arriba.", "No te inclines hacia delante."],
    },
  },
  {
    id: "puente",
    name: "Puente de glúteos con peso",
    summary: "Glúteos",
    zones: ["glutes", "legs"],
    compound: false,
    floor: true,
    beta: true,
    avoidFor: [],
    mode: "reps",
    camera: { view: "de lado", note: "Túmbate boca arriba y pon el móvil en el suelo, de lado, a unos 2 metros. Que se vean tus hombros, cadera y rodillas." },
    weight: { text: (g) => bottleOrJug(g, "una botella apoyada sobre la cadera", "una garrafa apoyada sobre la cadera") },
    explainer: {
      video: "videos/puente.mp4",
      steps: [
        "Túmbate boca arriba, con las rodillas dobladas y los pies apoyados en el suelo.",
        "Apoya el peso sobre la cadera y sujétalo con las manos.",
        "Aprieta los glúteos y sube la cadera hasta que hombros, cadera y rodillas formen una línea.",
        "Aguanta un segundo arriba y baja despacio, sin dejarte caer.",
      ],
    },
    count: { metric: "hipAngle", rest: 125, peak: 165, minFraction: 0.9, tooShort: "higher" },
    rules: [],
    targets: { beginner: { reps: 10 }, regular: { reps: 15 } },
    phrases: {
      higher: ["Sube un poco más la cadera.", "Aprieta los glúteos y sube más."],
    },
  },
  {
    id: "curl",
    name: "Curl de bíceps",
    summary: "Brazos",
    zones: ["arms"],
    compound: false,
    floor: false,
    beta: false,
    avoidFor: [],
    mode: "reps",
    camera: { view: "de lado", note: "Pon el móvil de lado, a unos 2 metros y a la altura de la cadera." },
    weight: { text: (g) => bottleOrJug(g, "una botella en cada mano", "una garrafa pequeña o una botella de 1,5 litros en cada mano") },
    explainer: {
      video: "videos/curl.mp4",
      steps: [
        "De pie, con los pies a la anchura de los hombros y un peso en cada mano.",
        "Pega los codos al cuerpo y mantenlos quietos.",
        "Sube los pesos hacia los hombros doblando solo los codos.",
        "Baja despacio hasta estirar los brazos del todo, sin balancear el cuerpo.",
      ],
    },
    count: { metric: "elbowAngle", rest: 160, peak: 50, beginnerPeak: 62, minFraction: 0.9, tooShort: "higher" },
    rules: [
      { id: "elbowDrift", kind: "watch", metric: "elbowDrift", bad: "above", value: 22, phrase: "elbowDrift", priority: 1 },
      { id: "swing", kind: "watch", metric: "torsoLean", bad: "above", value: 15, phrase: "swing", priority: 2 },
    ],
    targets: { beginner: { reps: 10 }, regular: { reps: 12 } },
    phrases: {
      higher: ["Sube un poco más el peso.", "Dobla del todo el codo."],
      elbowDrift: ["Pega los codos al cuerpo.", "Los codos quietos, junto a las costillas."],
      swing: ["No te balancees, solo trabajan los brazos.", "Cuerpo quieto, sube sin impulso."],
    },
  },
  {
    id: "press",
    name: "Press de hombros",
    summary: "Hombros y brazos",
    zones: ["arms"],
    compound: false,
    floor: false,
    beta: false,
    avoidFor: ["shoulders"],
    mode: "reps",
    camera: { view: "de lado", note: "Pon el móvil de lado, a unos 2 metros y a la altura de la cadera." },
    weight: { text: (g) => bottleOrJug(g, "una botella en cada mano", "una botella de 1,5 litros en cada mano") },
    explainer: {
      video: "videos/press.mp4",
      steps: [
        "De pie, con un peso en cada mano a la altura de los hombros.",
        "Aprieta el abdomen y mantén las costillas recogidas.",
        "Empuja los pesos hacia arriba hasta estirar los brazos.",
        "Baja despacio hasta los hombros, sin arquear la espalda.",
      ],
    },
    count: { metric: "elbowAngle", rest: 85, peak: 165, minFraction: 0.92, tooShort: "higher" },
    rules: [{ id: "arch", kind: "watch", metric: "torsoLean", bad: "above", value: 15, phrase: "arch", priority: 1 }],
    targets: { beginner: { reps: 8 }, regular: { reps: 12 } },
    phrases: {
      higher: ["Estira los brazos del todo arriba.", "Sube más, hasta arriba."],
      arch: ["No arquees la espalda, abdomen apretado.", "Costillas abajo, cuerpo recto."],
    },
  },
  {
    id: "remo",
    name: "Remo inclinado con mochila",
    summary: "Espalda y brazos",
    zones: ["arms"],
    compound: false,
    floor: false,
    beta: true,
    avoidFor: ["back"],
    mode: "reps",
    camera: { view: "de lado", note: "Pon el móvil de lado, a unos 2 metros y a la altura de la cadera. Que se vea todo tu cuerpo inclinado." },
    weight: { text: (g) => (g.includes("backpack") ? "una mochila con libros, agarrada por las asas" : bottleOrJug(g, "una botella en cada mano", "una garrafa con asa")) },
    explainer: {
      video: "videos/remo.mp4",
      steps: [
        "De pie, con las rodillas ligeramente dobladas y la mochila colgando de los brazos.",
        "Inclina el tronco hacia delante con la espalda recta, sin curvarla.",
        "Tira de la mochila hacia el abdomen, llevando los codos hacia atrás.",
        "Baja despacio hasta estirar los brazos y repite.",
      ],
    },
    count: { metric: "elbowAngle", rest: 165, peak: 95, minFraction: 0.88, tooShort: "higher" },
    rules: [{ id: "tooUpright", kind: "watch", metric: "torsoLean", bad: "below", value: 30, phrase: "tooUpright", priority: 1 }],
    targets: { beginner: { reps: 8 }, regular: { reps: 10 } },
    phrases: {
      higher: ["Tira más, lleva los codos hacia atrás.", "Sube un poco más el peso."],
      tooUpright: ["Inclina un poco más el tronco.", "Cadera atrás y pecho hacia delante."],
    },
  },
  {
    id: "plancha",
    name: "Plancha",
    summary: "Abdomen y espalda",
    zones: ["abdomen"],
    compound: false,
    floor: true,
    beta: false,
    avoidFor: ["shoulders"],
    mode: "hold",
    camera: { view: "de lado", note: "Apoya el móvil en el suelo, de lado, a unos 2 metros. Tienes que verte de la cabeza a los pies." },
    weight: { text: () => null },
    explainer: {
      video: "videos/plancha.mp4",
      steps: [
        "Apoya los antebrazos en el suelo, con los codos justo debajo de los hombros.",
        "Estira las piernas y apoya la punta de los pies.",
        "Forma una línea recta de la cabeza a los talones.",
        "Aprieta abdomen y glúteos, y respira con calma.",
      ],
    },
    rules: [
      { id: "sag", kind: "watch", metric: "hipDrop", bad: "above", value: 9, phrase: "sag", priority: 1 },
      { id: "pike", kind: "watch", metric: "hipDrop", bad: "below", value: -9, phrase: "pike", priority: 1 },
    ],
    targets: { beginner: { seconds: 20 }, regular: { seconds: 30 } },
    phrases: {
      sag: ["Sube un poco la cadera, aprieta el abdomen.", "No hundas la cadera."],
      pike: ["Baja un poco la cadera, cuerpo recto.", "Cadera más abajo, en línea con la espalda."],
    },
  },
  {
    id: "deadbug",
    name: "Dead bug",
    summary: "Abdomen",
    zones: ["abdomen"],
    compound: false,
    floor: true,
    beta: true,
    avoidFor: [],
    mode: "guided",
    camera: { view: "de lado", note: "Túmbate boca arriba y apoya el móvil en el suelo, de lado, a unos 2 metros." },
    weight: { text: () => null },
    explainer: {
      video: "videos/deadbug.mp4",
      steps: [
        "Túmbate boca arriba, con los brazos estirados hacia el techo y las rodillas dobladas a 90 grados.",
        "Pega la zona lumbar al suelo y no la despegues.",
        "Baja a la vez un brazo y la pierna contraria, despacio, sin tocar el suelo.",
        "Vuelve al centro y cambia de lado. Sigue el ritmo que te marco.",
      ],
    },
    rules: [],
    guided: {
      repSeconds: 4,
      cues: [
        "Baja brazo derecho y pierna izquierda.",
        "Ahora brazo izquierdo y pierna derecha.",
      ],
    },
    targets: { beginner: { reps: 8 }, regular: { reps: 12 } },
    phrases: {},
  },
  {
    id: "sentadilla-press",
    name: "Sentadilla con press de hombros",
    summary: "Cuerpo completo",
    zones: ["full", "legs", "glutes", "arms"],
    compound: true,
    floor: false,
    beta: false,
    avoidFor: ["knees", "shoulders", "back"],
    mode: "reps",
    camera: { view: "en diagonal", note: "Apoya el móvil en diagonal, a unos 2 metros. Deja espacio por encima de tu cabeza." },
    weight: { text: (g) => bottleOrJug(g, "una botella en cada mano, a la altura de los hombros", "una botella de 1,5 litros en cada mano") },
    explainer: {
      video: "videos/sentadilla-press.mp4",
      steps: [
        "De pie, con los pies a la anchura de los hombros y un peso en cada mano, a la altura de los hombros.",
        "Haz una sentadilla: cadera atrás y abajo, pecho arriba, rodillas hacia fuera.",
        "Al subir, empuja con los talones y estira los brazos para llevar los pesos arriba.",
        "Baja los pesos a los hombros y repite sin parar.",
      ],
    },
    count: { metric: "kneeAngle", rest: 170, peak: 105, beginnerPeak: 115, minFraction: 0.9, tooShort: "tooShallow" },
    rules: [
      { id: "pressTop", kind: "reach", metric: "wristOverhead", goal: "atLeast", value: 30, phrase: "pressTop", priority: 1 },
      { id: "kneesIn", kind: "watch", metric: "kneeAnkleRatio", bad: "below", value: 0.7, phrase: "kneesIn", priority: 1 },
      { id: "chestDown", kind: "watch", metric: "torsoLean", bad: "above", value: 45, phrase: "chestDown", priority: 2 },
      { id: "heelsUp", kind: "watch", metric: "heelLift", bad: "above", value: 3, phrase: "heelsUp", priority: 2 },
    ],
    targets: { beginner: { reps: 8 }, regular: { reps: 10 } },
    phrases: {
      tooShallow: ["Baja un poco más, tú puedes.", "Un poquito más abajo."],
      pressTop: ["Empuja los pesos hasta arriba del todo.", "Estira los brazos al subir."],
      kneesIn: ["Empuja las rodillas hacia fuera.", "Abre un poco las rodillas."],
      chestDown: ["Pecho arriba, mira al frente.", "Sube el pecho."],
      heelsUp: ["Pisa fuerte con los talones.", "Talones al suelo."],
    },
  },
];

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);
