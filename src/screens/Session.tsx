import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CoachAvatar, CoachBackdrop, COACH_NAME } from "../components/Coach";
import { IconClose } from "../components/icons";
import { COMMON_PHRASES, exerciseById, type Exercise } from "../data/exercises";
import { createEngine, type Engine, type EngineEvent } from "../lib/engine";
import type { Session as PlanSession, PlannedExercise } from "../lib/plan";
import { trainingNotice } from "../lib/safety";
import { todayISO } from "../lib/storage";
import type { HistoryEntry, Profile, Settings } from "../lib/types";
import { usePose } from "../lib/usePose";
import { say, stopVoice, unlockVoice } from "../lib/voice";

type Step =
  | { kind: "intro" }
  | { kind: "explain"; ex: number }
  | { kind: "set"; ex: number; setNo: number }
  | { kind: "rest" }
  | { kind: "summary" };

type Pose = ReturnType<typeof usePose>;

const REST_SECONDS = 30;
const pickOne = (a: string[]) => a[Math.floor(Math.random() * a.length)];

function buildSteps(session: PlanSession): Step[] {
  const steps: Step[] = [{ kind: "intro" }];
  const last = session.exercises.length - 1;
  session.exercises.forEach((pe, ei) => {
    steps.push({ kind: "explain", ex: ei });
    for (let s = 1; s <= pe.sets; s++) {
      steps.push({ kind: "set", ex: ei, setNo: s });
      if (!(ei === last && s === pe.sets)) steps.push({ kind: "rest" });
    }
  });
  steps.push({ kind: "summary" });
  return steps;
}

const targetText = (ex: Exercise, pe: PlannedExercise) => (ex.mode === "hold" ? `${pe.seconds} s` : `${pe.reps} repeticiones`);

export default function Session({
  session,
  profile,
  settings,
  onFinish,
  onExit,
}: {
  session: PlanSession;
  profile: Profile;
  settings: Settings;
  onFinish: (e: HistoryEntry) => void;
  onExit: () => void;
}) {
  const steps = useMemo(() => buildSteps(session), [session]);
  const [i, setI] = useState(0);
  const [caption, setCaption] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const pose = usePose();
  const results = useRef<Record<string, number>>({});
  const startedAt = useRef(Date.now());
  const step = steps[i];

  const speak = useCallback(
    (text: string) => {
      setCaption(text);
      say(text, settings.voice);
    },
    [settings.voice],
  );

  useEffect(() => {
    pose.skeletonRef.current = settings.skeleton;
  }, [settings.skeleton, pose.skeletonRef]);

  useEffect(() => () => stopVoice(), []);

  const next = useCallback(() => setI((x) => Math.min(x + 1, steps.length - 1)), [steps.length]);

  const exit = () => {
    pose.stop();
    stopVoice();
    onExit();
  };

  // Frase de Álex al entrar en cada pantalla
  useEffect(() => {
    if (step.kind === "explain") {
      const ex = exerciseById(session.exercises[step.ex].id)!;
      speak(`Vamos con ${ex.name.toLowerCase()}. Mira cómo se hace y colócate.`);
    } else if (step.kind === "rest") {
      const nx = steps[i + 1];
      const label = nx?.kind === "explain" ? exerciseById(session.exercises[nx.ex].id)!.name.toLowerCase() : nx?.kind === "set" ? `la serie ${nx.setNo}` : "";
      speak(`Descansa y respira. Después: ${label}.`);
    } else if (step.kind === "summary") {
      speak(`¡Sesión completada, ${profile.name}! Lo has hecho genial.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const begin = async () => {
    unlockVoice();
    const ok = await pose.start(settings.frontCamera);
    if (ok) next();
  };

  const complete = (ex: Exercise, amount: number) => {
    results.current[ex.id] = (results.current[ex.id] ?? 0) + amount;
    next();
  };

  const finish = () => {
    pose.stop();
    const entry: HistoryEntry = {
      date: todayISO(),
      title: session.title,
      minutes: Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)),
      results: session.exercises.map((pe) => {
        const ex = exerciseById(pe.id)!;
        return { id: pe.id, done: results.current[pe.id] ?? 0, unit: ex.mode === "hold" ? "seg" : "reps" };
      }),
    };
    onFinish(entry);
  };

  const showPip = step.kind === "set" && pose.status === "ready";
  const progress = `${Math.max(0, steps.slice(0, i).filter((s) => s.kind === "set").length)} de ${steps.filter((s) => s.kind === "set").length} series`;

  return (
    <div className="session" role="dialog" aria-label="Sesión de entrenamiento">
      <div className="top">
        <button className="iconbtn" onClick={() => setConfirmExit(true)} aria-label="Salir del entrenamiento"><IconClose /></button>
        <h2>{step.kind === "set" || step.kind === "explain" ? exerciseById(session.exercises[step.ex].id)!.name : session.title}</h2>
        <span className="muted" style={{ color: "#CFC3E6", fontSize: 14, minWidth: 44, textAlign: "right" }}>{step.kind !== "intro" && step.kind !== "summary" ? progress : ""}</span>
      </div>

      {step.kind === "set" && (
        <>
          {showPip ? <div className="shade" /> : <CoachBackdrop />}
          {showPip && <div className="coachpip"><CoachAvatar /></div>}
          <span className="aibadge" style={{ position: "absolute", top: "calc(66px + env(safe-area-inset-top))", left: 0 }}>{COACH_NAME}, entrenador creado con IA</span>
        </>
      )}

      {/* La cámara está siempre montada; solo cambia dónde se ve */}
      <div className={`cam ${showPip ? "full" : "hidden"} ${settings.frontCamera ? "mirror" : ""}`}>
        <video ref={pose.videoRef} playsInline muted />
        <canvas ref={pose.canvasRef} />
      </div>

      {step.kind === "intro" && <Intro session={session} profile={profile} pose={pose} onStart={begin} onSkipCamera={next} />}

      {step.kind === "explain" && (
        <Explain ex={exerciseById(session.exercises[step.ex].id)!} pe={session.exercises[step.ex]} profile={profile} caption={caption} onGo={next} />
      )}

      {step.kind === "set" && (
        <SetView
          key={i}
          ex={exerciseById(session.exercises[step.ex].id)!}
          pe={session.exercises[step.ex]}
          setNo={step.setNo}
          profile={profile}
          settings={settings}
          pose={pose}
          caption={caption}
          speak={speak}
          onComplete={complete}
        />
      )}

      {step.kind === "rest" && <Rest key={i} caption={caption} onDone={next} />}

      {step.kind === "summary" && (
        <div className="panel">
          <div className="coachline">
            <div className="avatar-s"><CoachAvatar /></div>
            <div className="bubble">{caption}</div>
          </div>
          <ul className="results lightlist">
            {session.exercises.map((pe) => {
              const ex = exerciseById(pe.id)!;
              const done = results.current[pe.id] ?? 0;
              return (
                <li key={pe.id}>
                  <span>{ex.name}</span>
                  <b>{done} {ex.mode === "hold" ? "s" : "rep."}</b>
                </li>
              );
            })}
          </ul>
          <button className="btn" onClick={finish}>Guardar y terminar</button>
        </div>
      )}

      {confirmExit && (
        <div className="confirm">
          <h2>¿Salir del entrenamiento?</h2>
          <p>Si sales ahora, esta sesión no se guardará.</p>
          <button className="btn" onClick={() => setConfirmExit(false)}>Seguir entrenando</button>
          <button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.3)" }} onClick={exit}>Salir</button>
        </div>
      )}
    </div>
  );
}

function Intro({ session, profile, pose, onStart, onSkipCamera }: { session: PlanSession; profile: Profile; pose: Pose; onStart: () => void; onSkipCamera: () => void }) {
  const notice = trainingNotice(profile);
  return (
    <div className="panel">
      <div className="coachline">
        <div className="avatar-s"><CoachAvatar /></div>
        <div className="bubble">Hola, {profile.name}. Soy {COACH_NAME}, un entrenador creado con IA. Hoy toca {session.title.toLowerCase()}. Te iré viendo con la cámara y te corregiré.</div>
      </div>
      <div className="lightlist">
        <b>Hoy haremos</b>
        <ol>
          {session.exercises.map((pe) => {
            const ex = exerciseById(pe.id)!;
            return <li key={pe.id}>{ex.name}: {pe.sets} series de {targetText(ex, pe)}</li>;
          })}
        </ol>
      </div>
      <div className="lightlist">
        <b>Antes de empezar</b>
        <ol>
          <li>Apoya el móvil a unos 2 metros, con espacio libre alrededor.</li>
          <li>Sube el volumen: te hablaré durante el ejercicio.</li>
          <li>La primera vez, la cámara tarda unos segundos en prepararse.</li>
        </ol>
      </div>
      {notice && <p className="warn" style={{ margin: 0 }}>{notice}</p>}
      {pose.error && (
        <>
          <p className="warn" style={{ margin: 0 }}>{pose.error}</p>
          <button className="link" style={{ color: "#CFC3E6" }} onClick={onSkipCamera}>Continuar sin cámara (solo para ver la app)</button>
        </>
      )}
      <button className="btn sticky" onClick={onStart} disabled={pose.status === "loading"}>
        {pose.status === "loading" ? "Preparando la cámara…" : "Activar cámara y empezar"}
      </button>
    </div>
  );
}

function Explain({ ex, pe, profile, caption, onGo }: { ex: Exercise; pe: PlannedExercise; profile: Profile; caption: string; onGo: () => void }) {
  const [videoOk, setVideoOk] = useState(true);
  const weight = ex.weight.text(profile.gear);
  return (
    <div className="panel">
      <div className="coachline">
        <div className="avatar-s"><CoachAvatar /></div>
        <div className="bubble">{caption}</div>
      </div>
      {videoOk && <video className="explain" src={ex.explainer.video} controls playsInline preload="metadata" onError={() => setVideoOk(false)} />}
      <div className="lightlist">
        <b>Cómo se hace</b>
        <ol>{ex.explainer.steps.map((t) => <li key={t}>{t}</li>)}</ol>
      </div>
      <div className="lightlist">
        <b>Colócate así</b>
        <p style={{ marginTop: 4 }}>{ex.camera.note}</p>
        {weight && <p style={{ marginTop: 8 }}>Para pesa: {weight}.</p>}
        <p style={{ marginTop: 8 }}>{pe.sets} series de {targetText(ex, pe)}.</p>
        {ex.mode === "guided" && <p style={{ marginTop: 8 }}>En este ejercicio te marco el ritmo yo; la cámara no cuenta las repeticiones.</p>}
        {ex.beta && ex.mode !== "guided" && <p style={{ marginTop: 8 }}>La detección de este ejercicio está en pruebas: si no te cuenta bien, usa "Siguiente".</p>}
      </div>
      <button className="btn sticky" onClick={onGo}>Estoy lista, empezar</button>
    </div>
  );
}

function Rest({ caption, onDone }: { caption: string; onDone: () => void }) {
  const [left, setLeft] = useState(REST_SECONDS);
  useEffect(() => {
    const id = setInterval(() => setLeft((x) => x - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0) onDone();
  }, [left, onDone]);
  return (
    <div className="panel" style={{ justifyContent: "center" }}>
      <div className="restnum" aria-live="off">{Math.max(left, 0)}</div>
      <p style={{ textAlign: "center", fontSize: 19 }}>{caption}</p>
      <div className="coachline" style={{ justifyContent: "center" }}>
        <div className="avatar-s" style={{ width: 96 }}><CoachAvatar /></div>
      </div>
      <button className="btn ghost" onClick={onDone}>Saltar descanso</button>
    </div>
  );
}

function SetView({
  ex, pe, setNo, profile, settings, pose, caption, speak, onComplete,
}: {
  ex: Exercise;
  pe: PlannedExercise;
  setNo: number;
  profile: Profile;
  settings: Settings;
  pose: Pose;
  caption: string;
  speak: (t: string) => void;
  onComplete: (ex: Exercise, amount: number) => void;
}) {
  const engineRef = useRef<Engine | null>(null);
  const prepRef = useRef(ex.floor ? 8 : 4);
  const finished = useRef(false);
  const [prep, setPrep] = useState(prepRef.current);
  const [count, setCount] = useState(0);
  const [hint, setHint] = useState("");
  const [debug, setDebug] = useState("");
  const frames = useRef(0);
  const isHold = ex.mode === "hold";
  const goal = isHold ? pe.seconds ?? 0 : pe.reps ?? 0;

  if (!engineRef.current) engineRef.current = createEngine(ex, profile.level, { reps: pe.reps, seconds: pe.seconds });
  const engine = engineRef.current;

  const handle = useCallback(
    (events: EngineEvent[]) => {
      for (const e of events) {
        if (e.type === "rep") setCount(e.count);
        else if (e.type === "seconds") setCount(e.value);
        else if (e.type === "say") speak(e.text);
        else if (e.type === "done" && !finished.current) {
          finished.current = true;
          speak(pickOne(COMMON_PHRASES.setDone));
          const amount = isHold ? Math.max(engine.seconds, goal) : engine.count;
          window.setTimeout(() => onComplete(ex, amount), 1800);
        }
      }
    },
    [speak, onComplete, ex, engine, isHold, goal],
  );

  // cuenta atrás para colocarse
  useEffect(() => {
    speak(`Serie ${setNo}. Colócate, empezamos en unos segundos.`);
    const id = window.setInterval(() => {
      prepRef.current = Math.max(0, prepRef.current - 1);
      setPrep(prepRef.current);
      if (prepRef.current === 0) {
        window.clearInterval(id);
        speak("¡Vamos!");
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // fotogramas de la cámara
  useEffect(() => {
    if (ex.mode === "guided") return;
    pose.handlerRef.current = (m, now) => {
      if (prepRef.current > 0 || finished.current) return;
      handle(engine.update(m, now));
      const h = engine.hint;
      setHint((p) => (p === h ? p : h));
      frames.current += 1;
      if (settings.tuning && frames.current % 6 === 0) setDebug(engine.debug);
    };
    return () => {
      pose.handlerRef.current = null;
    };
  }, [engine, ex.mode, handle, pose.handlerRef, settings.tuning]);

  // modo guiado: ritmo por tiempo
  useEffect(() => {
    if (ex.mode !== "guided") return;
    const id = window.setInterval(() => {
      if (prepRef.current > 0 || finished.current) return;
      handle(engine.tick(performance.now()));
    }, 250);
    return () => window.clearInterval(id);
  }, [engine, ex.mode, handle]);

  const skip = () => {
    if (finished.current) return;
    finished.current = true;
    onComplete(ex, isHold ? engine.seconds : engine.count);
  };

  return (
    <div className="stage">
      <div style={{ flex: 1 }} />
      {prep === 0 && hint && ex.mode !== "guided" && <div className="warn">{hint}</div>}
      {settings.tuning && debug && <pre className="debug">{debug}</pre>}
      <div className="counter" aria-live="polite">
        {prep > 0 ? (
          <>
            <div className="n">{prep}</div>
            <div className="l">Colócate</div>
          </>
        ) : (
          <>
            <div className="n">{count}<small> / {goal}</small></div>
            <div className="l">{isHold ? "segundos" : "repeticiones"}, serie {setNo}</div>
          </>
        )}
      </div>
      <div className="caption" aria-live="polite">{caption || " "}</div>
      <button className="link" style={{ color: "#CFC3E6", position: "relative", zIndex: 3, alignSelf: "center", marginBottom: "calc(14px + env(safe-area-inset-bottom))" }} onClick={skip}>
        Siguiente
      </button>
    </div>
  );
}
