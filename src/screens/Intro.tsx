import { useRef, useState } from "react";

// Vídeos de presentación de Álex (solo la primera vez que se abre la app).
// Para cambiar el orden, edita esta lista.
const VIDEOS = ["videos/intro-1.mp4", "videos/intro-2.mp4", "videos/intro-3.mp4"];

export default function Intro({ onDone }: { onDone: () => void }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  const start = () => {
    setStarted(true);
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => setFailed(true));
  };

  const next = () => {
    if (i >= VIDEOS.length - 1) return onDone();
    const v = ref.current;
    setI(i + 1);
    if (v) {
      v.src = VIDEOS[i + 1];
      v.play().catch(() => setFailed(true));
    }
  };

  return (
    <div className="intro">
      <video
        ref={ref}
        src={VIDEOS[0]}
        playsInline
        preload="auto"
        onEnded={next}
        onError={() => setFailed(true)}
        className="intro-video"
      />
      <div className="intro-shade" />
      <div className="intro-bars" aria-hidden>
        {VIDEOS.map((_, k) => (
          <span key={k} className={k < i ? "done" : k === i && started ? "now" : ""} />
        ))}
      </div>
      <button className="intro-skip" onClick={onDone}>
        Saltar
      </button>
      <div className="intro-badge">Álex, entrenador creado con IA</div>
      {(!started || failed) && (
        <div className="intro-start">
          <h1>Conoce a Álex</h1>
          <p>Tu entrenador personal, en menos de un minuto.</p>
          <button className="btn" onClick={failed ? onDone : start}>
            {failed ? "Continuar" : "Toca para empezar"}
          </button>
        </div>
      )}
      {started && !failed && (
        <button className="intro-next" onClick={next}>
          {i >= VIDEOS.length - 1 ? "Empezar" : "Siguiente"}
        </button>
      )}
    </div>
  );
}
