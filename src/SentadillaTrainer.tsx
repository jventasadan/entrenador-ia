// Prototipo: sentadilla con peso, con cámara, conteo y correcciones por voz.
// Requisitos: npm i @mediapipe/tasks-vision@0.10.14
// Colocar junto a sentadilla.config.ts. La página debe servirse por https.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import { sentadilla, type Metric } from "./sentadilla.config";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Fotogramas seguidos con un fallo antes de avisar (evita avisos por ruido)
const PERSIST_FRAMES = 8;

// Índices de los puntos de MediaPipe Pose
const IDX = {
  LS: 11, RS: 12, LW: 15, RW: 16, LH: 23, RH: 24,
  LK: 25, RK: 26, LA: 27, RA: 28, LHEEL: 29, RHEEL: 30, LF: 31, RF: 32,
};

type P = NormalizedLandmark;
type Metrics = Partial<Record<Metric, number>>;

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: 0, visibility: 1 });

function angle(a: P, b: P, c: P) {
  const abx = a.x - b.x, aby = a.y - b.y, cbx = c.x - b.x, cby = c.y - b.y;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (!mag) return 180;
  const cos = Math.min(1, Math.max(-1, (abx * cbx + aby * cby) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

// Calcula las medidas de la config usando el lado del cuerpo que mejor se ve
function computeMetrics(lm: P[]): Metrics | null {
  const vis = (ids: number[]) => ids.reduce((s, i) => s + (lm[i].visibility ?? 0), 0) / ids.length;
  const left = vis([IDX.LH, IDX.LK, IDX.LA]) >= vis([IDX.RH, IDX.RK, IDX.RA]);
  const [s, h, k, a, heel, foot] = left
    ? [IDX.LS, IDX.LH, IDX.LK, IDX.LA, IDX.LHEEL, IDX.LF]
    : [IDX.RS, IDX.RH, IDX.RK, IDX.RA, IDX.RHEEL, IDX.RF];
  if (vis([h, k, a]) < 0.5) return null;

  const bodyHeight = dist(lm[s], lm[a]) || 1;
  const m: Metrics = {};

  m.kneeAngle = angle(lm[h], lm[k], lm[a]);
  m.torsoLeanAngle =
    (Math.atan2(Math.abs(lm[s].x - lm[h].x), lm[h].y - lm[s].y) * 180) / Math.PI;
  m.heelLift = ((lm[foot].y - lm[heel].y) / bodyHeight) * 100;

  const bothLegs = vis([IDX.LK, IDX.RK, IDX.LA, IDX.RA]) > 0.5;
  const ankleGap = Math.abs(lm[IDX.LA].x - lm[IDX.RA].x);
  if (bothLegs && ankleGap > 0.02) {
    m.kneeAnkleRatio = Math.abs(lm[IDX.LK].x - lm[IDX.RK].x) / ankleGap;
  }

  if (vis([IDX.LW, IDX.RW, IDX.LS, IDX.RS, IDX.LH, IDX.RH]) > 0.5) {
    const shoulders = mid(lm[IDX.LS], lm[IDX.RS]);
    const hips = mid(lm[IDX.LH], lm[IDX.RH]);
    const torso = dist(shoulders, hips) || 1;
    const chest = { ...shoulders, x: shoulders.x + 0.25 * (hips.x - shoulders.x), y: shoulders.y + 0.25 * (hips.y - shoulders.y) };
    m.wristChestDistance = (dist(mid(lm[IDX.LW], lm[IDX.RW]), chest) / torso) * 100;
  }
  return m;
}

type Engine = {
  phase: "up" | "down";
  smooth: number;
  minAngle: number;
  snapshot: Metrics | null;
  bad: Record<string, number>;
  corrections: number;
  lastSpoken: number;
  reps: number;
};
const newEngine = (): Engine => ({
  phase: "up", smooth: 180, minAngle: 180, snapshot: null,
  bad: {}, corrections: 0, lastSpoken: 0, reps: 0,
});

const fmt = (v: number | undefined, d = 0) => (v === undefined ? "-" : v.toFixed(d));

const C = {
  bg: "#1E1530", surface: "#2C2145", text: "#F6F1FF",
  muted: "#B8ACD6", accent: "#FFC857", line: "#44356A",
};

type Stage = "intro" | "explain" | "loading" | "running" | "error";

// Voces masculinas en español que suelen venir en iPhone, Mac, Android y Windows.
// El orden marca la preferencia: primero España, luego Latinoamérica.
const MALE_NAMES = ["jorge", "diego", "juan", "pablo", "carlos", "enrique", "alvaro", "álvaro", "raul", "raúl", "eddy", "reed", "rocko", "male", "hombre"];

function pickMaleSpanishVoice(): SpeechSynthesisVoice | null {
  if (!("speechSynthesis" in window)) return null;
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

export default function SentadillaTrainer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const rafRef = useRef(0);
  const lastVideoTime = useRef(-1);
  const frameCount = useRef(0);
  const engine = useRef<Engine>(newEngine());

  const [stage, setStage] = useState<Stage>("intro");
  const [error, setError] = useState("");
  const [reps, setReps] = useState(0);
  const [message, setMessage] = useState("");
  const [hint, setHint] = useState("");
  const [debug, setDebug] = useState("");
  const [videoOk, setVideoOk] = useState(true);
  const [dims, setDims] = useState({ w: 3, h: 4 });
  const [opts, setOpts] = useState({ voice: true, beginner: true, skeleton: true, tuning: false });
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const speak = useCallback((text: string) => {
    setMessage(text);
    if (!optsRef.current.voice || !("speechSynthesis" in window)) return;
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
  }, []);

  const say = useCallback(
    (key: string) => {
      const list = sentadilla.phrases[key];
      if (!list?.length) return;
      speak(list[Math.floor(Math.random() * list.length)]);
      engine.current.lastSpoken = performance.now();
    },
    [speak]
  );

  const processFrame = useCallback(
    (lm: P[]) => {
      const cfg = sentadilla;
      const s = engine.current;
      const m = computeMetrics(lm);
      if (!m || m.kneeAngle === undefined) {
        setHint("No te veo entera. Aléjate un poco del móvil.");
        return;
      }
      setHint("");
      s.smooth = s.smooth * 0.5 + m.kneeAngle * 0.5;

      if (optsRef.current.tuning && frameCount.current % 6 === 0) {
        setDebug(
          `rodilla ${fmt(m.kneeAngle)}° (mínimo ${fmt(s.minAngle)}°)\n` +
            `tronco ${fmt(m.torsoLeanAngle)}°\n` +
            `talón ${fmt(m.heelLift, 1)}\n` +
            `rodillas/tobillos ${fmt(m.kneeAnkleRatio, 2)}\n` +
            `peso-pecho ${fmt(m.wristChestDistance)}`
        );
      }

      const now = performance.now();
      const { standingAngle, bottomAngle, beginnerBottomAngle } = cfg.repCounting;
      const target = optsRef.current.beginner ? beginnerBottomAngle : bottomAngle;

      if (s.phase === "up") {
        if (s.smooth < 150) {
          s.phase = "down";
          s.minAngle = s.smooth;
          s.snapshot = m;
          s.corrections = 0;
          s.bad = {};
        }
        return;
      }

      if (s.smooth < s.minAngle) {
        s.minAngle = s.smooth;
        s.snapshot = m;
      }

      // Reglas que se vigilan durante toda la bajada
      for (const r of cfg.rules) {
        if (r.phase !== "anytime") continue;
        const v = m[r.metric];
        if (v === undefined) continue;
        const bad = r.condition === "above" ? v > r.threshold : v < r.threshold;
        s.bad[r.id] = bad ? (s.bad[r.id] ?? 0) + 1 : 0;
      }
      if (s.corrections < cfg.feedback.maxCorrectionsPerRep && now - s.lastSpoken > cfg.feedback.cooldownMs) {
        const active = cfg.rules
          .filter((r) => (s.bad[r.id] ?? 0) >= PERSIST_FRAMES)
          .sort((a, b) => a.priority - b.priority)[0];
        if (active) {
          say(active.phraseKey);
          s.corrections += 1;
          s.bad[active.id] = 0;
        }
      }

      // Fin de la repetición: la usuaria ha vuelto a ponerse de pie
      if (s.smooth > standingAngle - 10) {
        s.phase = "up";
        const failed = cfg.rules.filter((r) => {
          if (r.phase !== "bottom") return false;
          const v = s.snapshot?.[r.metric];
          if (v === undefined) return false;
          const limit = r.id === "tooShallow" ? target : r.threshold;
          return r.condition === "above" ? v > limit : v < limit;
        });
        if (failed.length) {
          if (now - s.lastSpoken > 1500) say(failed[0].phraseKey);
        } else {
          s.reps += 1;
          setReps(s.reps);
          if (s.reps % cfg.feedback.motivateEveryReps === 0) say("motivation");
        }
      }
    },
    [say]
  );

  const loop = useCallback((): void => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (video && canvas && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTime.current) {
      lastVideoTime.current = video.currentTime;
      frameCount.current += 1;
      const result = landmarker.detectForVideo(video, performance.now());
      const lm = result.landmarks[0];
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (lm && optsRef.current.skeleton) {
          const du = new DrawingUtils(ctx);
          du.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, { color: C.accent, lineWidth: 3 });
          du.drawLandmarks(lm, { color: "#FFFFFF", radius: 3 });
        }
      }
      if (lm) processFrame(lm);
      else setHint("No te veo. Colócate frente a la cámara.");
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [processFrame]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    // Desbloquea la voz en iOS: debe lanzarse dentro del toque del botón
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices(); // en algunos móviles la lista de voces carga tarde
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    }
    setStage("loading");
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      const w = video.videoWidth || 480, h = video.videoHeight || 640;
      setDims({ w, h });
      if (canvasRef.current) {
        canvasRef.current.width = w;
        canvasRef.current.height = h;
      }
      try {
        wakeRef.current = (await navigator.wakeLock?.request("screen")) ?? null; // pantalla siempre encendida
      } catch { /* no es imprescindible */ }

      const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
      landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });

      engine.current = newEngine();
      lastVideoTime.current = -1;
      setReps(0);
      setStage("running");
      speak("Vamos allá. Colócate de pie, de cuerpo entero, y empieza cuando quieras.");
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      stop();
      setError(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Necesito acceso a la cámara. Permítelo en los ajustes del navegador y vuelve a empezar."
          : "No se ha podido iniciar. Comprueba la conexión y que la página use https."
      );
      setStage("error");
    }
  };

  const finish = () => {
    stop();
    setMessage("");
    setHint("");
    setStage("intro");
  };

  const toggle = (k: keyof typeof opts) => setOpts((o) => ({ ...o, [k]: !o[k] }));
  const showCamera = stage === "running" || stage === "loading";

  return (
    <main style={{ background: C.bg, color: C.text, minHeight: "100dvh", display: "flex", justifyContent: "center", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 520, padding: 16, boxSizing: "border-box" }}>
        <h1 style={{ fontSize: 24, margin: "8px 0 16px" }}>{sentadilla.name}</h1>

        {/* Cámara (siempre montada para poder arrancarla desde el botón) */}
        <div
          style={{
            display: showCamera ? "block" : "none",
            position: "relative",
            margin: "0 auto",
            width: `min(100%, calc(72dvh * ${dims.w / dims.h}))`,
            aspectRatio: `${dims.w} / ${dims.h}`,
            borderRadius: 20,
            overflow: "hidden",
            background: "#000",
          }}
        >
          <video ref={videoRef} playsInline muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: "scaleX(-1)" }} />
          <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: "scaleX(-1)" }} />
          {stage === "running" && (
            <div style={{ position: "absolute", top: 12, left: 12, background: "rgba(30,21,48,0.78)", borderRadius: 16, padding: "8px 16px" }}>
              <div style={{ fontSize: 48, lineHeight: 1, fontWeight: 700, color: C.accent, fontVariantNumeric: "tabular-nums" }}>{reps}</div>
              <div style={{ fontSize: 13, color: C.muted }}>repeticiones</div>
            </div>
          )}
          {opts.tuning && debug && (
            <pre style={{ position: "absolute", top: 12, right: 12, margin: 0, fontSize: 12, background: "rgba(30,21,48,0.85)", padding: 8, borderRadius: 12 }}>{debug}</pre>
          )}
          {stage === "loading" && (
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(30,21,48,0.7)" }}>
              Preparando la cámara…
            </div>
          )}
        </div>

        {stage === "running" && (
          <>
            <div aria-live="polite" style={{ minHeight: 56, margin: "16px 0 4px", fontSize: 20, textAlign: "center" }}>{message}</div>
            <div style={{ minHeight: 20, textAlign: "center", color: C.accent, fontSize: 14 }}>{hint}</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
              <Chip on={opts.skeleton} onClick={() => toggle("skeleton")}>Esqueleto</Chip>
              <Chip on={opts.voice} onClick={() => toggle("voice")}>Voz</Chip>
              <Chip on={opts.tuning} onClick={() => toggle("tuning")}>Ajuste</Chip>
              <Chip on={false} onClick={finish}>Terminar</Chip>
            </div>
          </>
        )}

        {stage === "explain" && (
          <section>
            <p style={{ color: C.muted, margin: "0 0 12px" }}>Así se hace. Míralo antes de empezar.</p>
            {videoOk && (
              <video
                src={sentadilla.explainer.video}
                controls
                playsInline
                preload="metadata"
                onError={() => setVideoOk(false)}
                style={{ width: "100%", borderRadius: 16, background: "#000", maxHeight: "55dvh" }}
              />
            )}
            <ol style={{ paddingLeft: 22, lineHeight: 1.6, margin: "16px 0" }}>
              {sentadilla.explainer.steps.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <button
              onClick={start}
              style={{ width: "100%", padding: 16, fontSize: 18, fontWeight: 700, border: 0, borderRadius: 16, background: C.accent, color: C.bg, cursor: "pointer" }}
            >
              Empezar el ejercicio
            </button>
            <button
              onClick={() => setStage("intro")}
              style={{ width: "100%", padding: 12, marginTop: 8, fontSize: 15, border: 0, background: "transparent", color: C.muted, cursor: "pointer" }}
            >
              Volver
            </button>
          </section>
        )}

        {(stage === "intro" || stage === "error") && (
          <section>
            {stage === "error" && <p style={{ color: C.accent }}>{error}</p>}
            <p style={{ color: C.muted, lineHeight: 1.5 }}>
              Apoya el móvil en diagonal, a unos {sentadilla.camera.distanceMeters} metros y a la altura de la {sentadilla.camera.heightReference}.
              Tienes que verte de cuerpo entero.
            </p>
            <ul style={{ paddingLeft: 20, lineHeight: 1.6 }}>
              {sentadilla.safetyWarnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
            <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
              <Chip on={opts.beginner} onClick={() => setOpts((o) => ({ ...o, beginner: true }))}>Principiante</Chip>
              <Chip on={!opts.beginner} onClick={() => setOpts((o) => ({ ...o, beginner: false }))}>Normal</Chip>
            </div>
            <button
              onClick={stage === "error" ? start : () => setStage("explain")}
              style={{ width: "100%", padding: 16, fontSize: 18, fontWeight: 700, border: 0, borderRadius: 16, background: C.accent, color: C.bg, cursor: "pointer" }}
            >
              Continuar
            </button>
            <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.5, marginTop: 16 }}>
              Prototipo de pruebas. No sustituye a un profesional. Si notas dolor, para.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      style={{
        padding: "10px 16px", borderRadius: 999, fontSize: 15, cursor: "pointer",
        border: `1px solid ${on ? C.accent : C.line}`,
        background: on ? C.accent : C.surface,
        color: on ? C.bg : C.text,
      }}
    >
      {children}
    </button>
  );
}
