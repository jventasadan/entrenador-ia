import type { Profile } from "./types";

export const MIN_AGE = 18;

export function bmi(p: Pick<Profile, "heightCm" | "weightKg">) {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

// Casos en los que la app NO da menú y recomienda ir a un profesional.
export function menuBlockReason(p: Profile): string | null {
  if (p.pregnantOrNursing) {
    return "Durante el embarazo y la lactancia las necesidades de alimentación son especiales. Para tu menú, consulta con tu médico o con un dietista-nutricionista.";
  }
  if (p.medical) {
    return "Como has indicado una condición médica, medicación o antecedentes con la alimentación, un menú automático no es lo adecuado. Consulta con tu médico o con un dietista-nutricionista.";
  }
  if (bmi(p) < 18.5) {
    return "Con los datos que has indicado, un menú orientado a tus objetivos no es adecuado. Consulta con tu médico o con un dietista-nutricionista.";
  }
  return null;
}

export function trainingNotice(p: Profile): string | null {
  if (p.pregnantOrNursing || p.medical) {
    return "Antes de entrenar, consulta con tu médico qué ejercicios son adecuados para ti.";
  }
  if (p.limits.length) {
    return "Has indicado molestias o lesiones: hemos quitado los ejercicios que más las cargan. Si tienes dolor, para y consulta con un profesional.";
  }
  return null;
}

export const GENERAL_DISCLAIMER =
  "Esta app no sustituye a un médico, a un entrenador ni a un dietista-nutricionista. Si notas dolor, mareo o malestar, para y consulta con un profesional.";
