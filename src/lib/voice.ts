// Voz del entrenador con la síntesis de voz del móvil. Más adelante se sustituirá
// por audios grabados con una voz de IA más natural.

const MALE_NAMES = ["jorge", "diego", "juan", "pablo", "carlos", "enrique", "alvaro", "álvaro", "raul", "raúl", "eddy", "reed", "rocko", "male", "hombre"];

function supported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function pickMaleSpanishVoice(): SpeechSynthesisVoice | null {
  if (!supported()) return null;
  const spanish = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("es"));
  const byName = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    return MALE_NAMES.findIndex((m) => n.includes(m));
  };
  const males = spanish.filter((v) => byName(v) >= 0);
  if (!males.length) return null;
  const rank = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase().startsWith("es-es") ? 0 : 100) + byName(v) + (v.localService ? 0 : 50);
  return males.sort((a, b) => rank(a) - rank(b))[0];
}

// Debe llamarse dentro de un toque del usuario (iOS bloquea el audio si no).
export function unlockVoice() {
  if (!supported()) return;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}

export function say(text: string, enabled: boolean) {
  if (!enabled || !supported() || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickMaleSpanishVoice();
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else {
    u.lang = "es-ES";
  }
  u.rate = 1.05;
  u.pitch = voice ? 0.9 : 0.7; // sin voz masculina disponible, se baja el tono
  window.speechSynthesis.speak(u);
}

export function stopVoice() {
  if (supported()) window.speechSynthesis.cancel();
}
