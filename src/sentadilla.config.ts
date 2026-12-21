// Sentadilla con peso: configuración del ejercicio.
// Valores orientativos: hay que afinarlos con pruebas reales
// y con la revisión de un profesional de Ciencias del Deporte.

// Puntos del cuerpo (nombres de MediaPipe Pose)
export type Landmark =
  | "LEFT_SHOULDER" | "RIGHT_SHOULDER"
  | "LEFT_HIP" | "RIGHT_HIP"
  | "LEFT_KNEE" | "RIGHT_KNEE"
  | "LEFT_ANKLE" | "RIGHT_ANKLE"
  | "LEFT_HEEL" | "RIGHT_HEEL"
  | "LEFT_WRIST" | "RIGHT_WRIST";

// Medidas que la app calcula a partir de los puntos
export type Metric =
  | "kneeAngle"          // ángulo cadera-rodilla-tobillo, en grados
  | "kneeAnkleRatio"     // distancia entre rodillas / distancia entre tobillos
  | "torsoLeanAngle"     // inclinación del tronco respecto a la vertical, en grados
  | "heelLift"           // elevación del talón, en % de la altura del cuerpo
  | "wristChestDistance"; // distancia muñeca-pecho, en % de la altura del tronco

export type Rule = {
  id: string;
  metric: Metric;
  phase: "bottom" | "anytime"; // "bottom" = se evalúa en el punto más bajo de cada repetición
  condition: "above" | "below"; // se avisa cuando la medida está por encima o por debajo del umbral
  threshold: number;
  phraseKey: string;
  priority: number; // 1 = se corrige primero
};

export type ExerciseConfig = {
  id: string;
  name: string;
  camera: {
    angleDegrees: number;
    distanceMeters: number;
    heightReference: string;
    fullBodyVisible: boolean;
  };
  landmarks: Landmark[];
  repCounting: {
    standingAngle: number;
    bottomAngle: number;
    beginnerBottomAngle: number;
    minFramesInPose: number;
  };
  rules: Rule[];
  feedback: {
    cooldownMs: number;
    maxCorrectionsPerRep: number;
    motivateEveryReps: number;
  };
  phrases: Record<string, string[]>;
  safetyWarnings: string[];
  // Pantalla previa al ejercicio: vídeo explicativo y pasos en texto
  explainer: {
    video: string;        // ruta dentro de /public, p. ej. "videos/sentadilla.mp4"
    steps: string[];      // se muestran siempre, y son el plan B si el vídeo no carga
  };
};

export const sentadilla: ExerciseConfig = {
  id: "sentadilla-peso",
  name: "Sentadilla con peso",

  camera: {
    angleDegrees: 45,
    distanceMeters: 2,
    heightReference: "cadera",
    fullBodyVisible: true,
  },

  landmarks: [
    "LEFT_SHOULDER", "RIGHT_SHOULDER",
    "LEFT_HIP", "RIGHT_HIP",
    "LEFT_KNEE", "RIGHT_KNEE",
    "LEFT_ANKLE", "RIGHT_ANKLE",
    "LEFT_HEEL", "RIGHT_HEEL",
    "LEFT_WRIST", "RIGHT_WRIST",
  ],

  // Una repetición cuenta cuando se pasa de "de pie" a "abajo" y se vuelve a subir
  repCounting: {
    standingAngle: 170,
    bottomAngle: 100,
    beginnerBottomAngle: 110,
    minFramesInPose: 3, // evita contar por ruido de la cámara
  },

  rules: [
    {
      id: "kneesIn",
      metric: "kneeAnkleRatio",
      phase: "anytime",
      condition: "below",
      threshold: 0.8,
      phraseKey: "kneesIn",
      priority: 1,
    },
    {
      id: "chestDown",
      metric: "torsoLeanAngle",
      phase: "anytime",
      condition: "above",
      threshold: 45,
      phraseKey: "chestDown",
      priority: 2,
    },
    {
      id: "heelsUp",
      metric: "heelLift",
      phase: "anytime",
      condition: "above",
      threshold: 3,
      phraseKey: "heelsUp",
      priority: 2,
    },
    {
      id: "tooShallow",
      metric: "kneeAngle",
      phase: "bottom",
      condition: "above",
      threshold: 100,
      phraseKey: "tooShallow",
      priority: 3,
    },
    {
      id: "weightFar",
      metric: "wristChestDistance",
      phase: "anytime",
      condition: "above",
      threshold: 25,
      phraseKey: "weightFar",
      priority: 4,
    },
  ],

  // Para que no se sature a la usuaria: una sola corrección cada vez
  feedback: {
    cooldownMs: 4000,
    maxCorrectionsPerRep: 1,
    motivateEveryReps: 3,
  },

  // Varias frases por caso para que el entrenador no se repita
  phrases: {
    tooShallow: [
      "Baja un poco más, tú puedes.",
      "Un poquito más abajo, sin prisa.",
    ],
    kneesIn: [
      "Empuja las rodillas hacia fuera.",
      "Abre un poco las rodillas.",
    ],
    chestDown: [
      "Pecho arriba, mira al frente.",
      "Sube el pecho, espalda recta.",
    ],
    heelsUp: [
      "Pisa fuerte con los talones.",
      "Reparte el peso en todo el pie.",
    ],
    weightFar: [
      "Pega el peso al pecho.",
      "Agarra el peso cerca del cuerpo.",
    ],
    motivation: [
      "¡Muy bien, tres más!",
      "¡Esa ha sido perfecta!",
      "¡Vas genial, sigue así!",
    ],
  },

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

  safetyWarnings: [
    "Agarra bien el peso y no uses objetos frágiles.",
    "Deja espacio libre a tu alrededor.",
    "Si notas dolor, para.",
  ],
};
