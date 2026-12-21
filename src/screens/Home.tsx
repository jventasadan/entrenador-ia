import { CoachAvatar, COACH_NAME } from "../components/Coach";
import { recipeById } from "../data/recipes";
import { SLOT_LABEL, buildWeek } from "../lib/menu";
import { buildPlan, sessionForToday, sessionMinutesEstimate, sessionsDoneThisWeek, startOfWeek, weekdayIndex, type Session } from "../lib/plan";
import { menuBlockReason, trainingNotice } from "../lib/safety";
import { todayISO } from "../lib/storage";
import type { AppState, Profile } from "../lib/types";
import { useMemo } from "react";

const DAYS = ["L", "M", "X", "J", "V", "S", "D"];

function greeting(name: string) {
  const h = new Date().getHours();
  const hi = h < 7 ? "Buenas madrugadas" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
  return `${hi}, ${name}`;
}

export default function Home({
  state,
  profile,
  onStart,
  onGoMenu,
}: {
  state: AppState;
  profile: Profile;
  onStart: (s: Session) => void;
  onGoMenu: () => void;
}) {
  const plan = useMemo(() => buildPlan(profile), [profile]);
  const { session, isToday } = sessionForToday(plan);
  const doneToday = state.history.some((h) => h.date === todayISO());
  const done = sessionsDoneThisWeek(state.history);
  const notice = trainingNotice(profile);
  const blocked = menuBlockReason(profile);
  const week = useMemo(() => (blocked ? null : buildWeek(profile, state.menu.seed, state.menu.swaps)), [profile, blocked, state.menu]);
  const today = weekdayIndex();
  const monday = startOfWeek();
  const doneDates = new Set(state.history.map((h) => h.date));

  return (
    <div className="page flush">
      <section className="hero">
        <div className="hero-body">
          <h1>{greeting(profile.name)}</h1>
          <p>
            {doneToday
              ? "Hoy ya has entrenado. Gran trabajo."
              : isToday
                ? `Hoy toca ${session.title.toLowerCase()}, unos ${sessionMinutesEstimate(session)} minutos.`
                : "Hoy descansas. Tu próxima sesión te espera."}
          </p>
          <button className="btn" onClick={() => onStart(session)}>
            {doneToday ? "Entrenar otra vez" : isToday ? `Entrenar con ${COACH_NAME}` : "Entrenar igualmente"}
          </button>
        </div>
        <div className="coachpic"><CoachAvatar /></div>
      </section>

      {notice && <p className="notice" style={{ marginTop: 18 }}>{notice}</p>}

      <section className="sec">
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Tu semana</h2>
          <span className="muted"><b style={{ color: "var(--ink)" }}>{done}</b> de {profile.daysPerWeek} sesiones</span>
        </div>
        <div className="week" role="list">
          {DAYS.map((d, idx) => {
            const date = new Date(monday);
            date.setDate(monday.getDate() + idx);
            const iso = todayISO(date);
            const planned = plan.weekdays.includes(idx);
            const cls = ["day", planned ? "plan" : "", doneDates.has(iso) ? "done" : "", idx === today ? "today" : ""].join(" ");
            return (
              <div key={d + idx} className={cls} role="listitem" aria-label={`${["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"][idx]}${planned ? ", entrenamiento" : ""}${doneDates.has(iso) ? ", hecho" : ""}`}>
                {d}
                <i>{doneDates.has(iso) ? "✓" : ""}</i>
              </div>
            );
          })}
        </div>
      </section>

      <section className="sec">
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Tu menú de hoy</h2>
          {week && <button className="link" onClick={onGoMenu}>Ver semana</button>}
        </div>
        {blocked && <p className="notice info">{blocked}</p>}
        {week && (
          <ul className="list">
            {week.days[today].meals.map((m) => {
              const r = m.recipeId ? recipeById(m.recipeId) : null;
              return (
                <li key={m.slot}>
                  <button className="item" onClick={onGoMenu}>
                    <span className="grow">
                      <small>{SLOT_LABEL[m.slot]}</small>
                      <b>{r ? r.name : "Sin receta con tus filtros"}</b>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
