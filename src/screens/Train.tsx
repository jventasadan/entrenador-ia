import { useMemo } from "react";
import { EXERCISES } from "../data/exercises";
import { ZONE_LABEL, availableExercises, buildPlan, sessionMinutesEstimate, singleExerciseSession, type Session } from "../lib/plan";
import { DAY_NAMES } from "../lib/menu";
import type { Profile } from "../lib/types";

export default function Train({ profile, onStart }: { profile: Profile; onStart: (s: Session) => void }) {
  const plan = useMemo(() => buildPlan(profile), [profile]);
  const available = new Set(availableExercises(profile).map((e) => e.id));

  return (
    <div className="page">
      <h1 style={{ fontSize: 30, marginBottom: 16 }}>Entrenar</h1>

      <section>
        <h2 style={{ fontSize: 21, marginBottom: 10 }}>Tus sesiones de la semana</h2>
        <ul className="list">
          {plan.sessions.map((s, idx) => (
            <li key={s.id}>
              <button className="item" onClick={() => onStart(s)}>
                <span className="grow">
                  <b>{DAY_NAMES[plan.weekdays[idx]]}: {s.title}</b>
                  <small>{s.exercises.length} ejercicios, unos {sessionMinutesEstimate(s)} minutos</small>
                </span>
                <span className="pill good">Empezar</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="sec">
        <h2>Ejercicios sueltos</h2>
        <p className="muted" style={{ marginBottom: 10 }}>Practica uno solo con {`Álex`}, por ejemplo para probar la cámara.</p>
        <ul className="list">
          {EXERCISES.map((ex) => {
            const ok = available.has(ex.id);
            return (
              <li key={ex.id}>
                <button className="item" disabled={!ok} style={ok ? undefined : { opacity: 0.45 }} onClick={() => onStart(singleExerciseSession(ex.id, profile))}>
                  <span className="grow">
                    <b>{ex.name}</b>
                    <small>{ex.zones.filter((z) => z !== "full").map((z) => ZONE_LABEL[z]).slice(0, 2).join(" y ") || ZONE_LABEL.full}</small>
                  </span>
                  {!ok && <span className="pill">Por tus molestias</span>}
                  {ok && ex.mode === "guided" && <span className="pill beta">Guiado</span>}
                  {ok && ex.beta && ex.mode !== "guided" && <span className="pill beta">En pruebas</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
