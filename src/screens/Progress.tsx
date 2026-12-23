import { useMemo, useState } from "react";
import { exerciseById } from "../data/exercises";
import { startOfWeek } from "../lib/plan";
import { todayISO } from "../lib/storage";
import type { AppState, HistoryEntry, Profile } from "../lib/types";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WEEKDAYS_SHORT = ["L", "M", "X", "J", "V", "S", "D"];
const WEEKDAYS_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

function formatMinutes(total: number) {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

function longDate(iso: string) {
  const d = parse(iso);
  return `${WEEKDAYS_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

function weekKey(d: Date) {
  return todayISO(startOfWeek(d));
}

/** Semanas seguidas (contando hacia atrás) en las que se cumplió el objetivo semanal. La semana en curso no rompe la racha si aún no se ha cumplido. */
function weeklyStreak(history: HistoryEntry[], goal: number) {
  const perWeek = new Map<string, number>();
  for (const h of history) perWeek.set(weekKey(parse(h.date)), (perWeek.get(weekKey(parse(h.date))) ?? 0) + 1);
  const cursor = startOfWeek();
  let streak = 0;
  if ((perWeek.get(todayISO(cursor)) ?? 0) >= goal) streak += 1;
  cursor.setDate(cursor.getDate() - 7);
  for (let i = 0; i < 520; i++) {
    if ((perWeek.get(todayISO(cursor)) ?? 0) >= goal) streak += 1;
    else break;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

export default function Progress({ state, profile }: { state: AppState; profile: Profile }) {
  const history = state.history;
  const goal = profile.daysPerWeek;
  const [open, setOpen] = useState<number | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);

  const totals = useMemo(() => {
    const minutes = history.reduce((a, h) => a + h.minutes, 0);
    const days = new Set(history.map((h) => h.date)).size;
    const byEx = new Map<string, { reps: number; secs: number; best: number }>();
    for (const h of history)
      for (const r of h.results) {
        const cur = byEx.get(r.id) ?? { reps: 0, secs: 0, best: 0 };
        if (r.unit === "seg") {
          cur.secs += r.done;
          cur.best = Math.max(cur.best, r.done);
        } else cur.reps += r.done;
        byEx.set(r.id, cur);
      }
    return { minutes, days, byEx, streak: weeklyStreak(history, goal) };
  }, [history, goal]);

  const weeks = useMemo(() => {
    const out: { label: string; minutes: number }[] = [];
    const start = startOfWeek();
    for (let i = 7; i >= 0; i--) {
      const from = new Date(start);
      from.setDate(from.getDate() - i * 7);
      const key = todayISO(from);
      const to = new Date(from);
      to.setDate(to.getDate() + 7);
      const toKey = todayISO(to);
      const minutes = history.filter((h) => h.date >= key && h.date < toKey).reduce((a, h) => a + h.minutes, 0);
      out.push({ label: `${from.getDate()}/${from.getMonth() + 1}`, minutes });
    }
    return out;
  }, [history]);
  const maxMin = Math.max(10, ...weeks.map((w) => w.minutes));

  const thisWeek = history.filter((h) => h.date >= weekKey(new Date())).length;

  const month = useMemo(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const trained = new Set(history.map((h) => h.date));
    const cells: { n: number; iso: string; done: boolean }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = todayISO(new Date(first.getFullYear(), first.getMonth(), d));
      cells.push({ n: d, iso, done: trained.has(iso) });
    }
    return { title: `${MONTHS[first.getMonth()]} ${first.getFullYear()}`, lead, cells, count: cells.filter((c) => c.done).length };
  }, [history, monthOffset]);

  const ordered = useMemo(
    () =>
      history
        .map((h, i) => ({ h, i }))
        .sort((a, b) => (a.h.date === b.h.date ? b.i - a.i : a.h.date < b.h.date ? 1 : -1)),
    [history],
  );

  if (history.length === 0) {
    return (
      <div className="page">
        <h1>Tu progreso</h1>
        <p className="notice info" style={{ marginTop: 16 }}>
          Aquí verás tus sesiones, el tiempo que dedicas y tu constancia semana a semana. Termina tu primer entrenamiento y empezará a llenarse.
        </p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Tu progreso</h1>

      <div className="stats">
        <div className="stat"><b>{history.length}</b><span>{history.length === 1 ? "sesión" : "sesiones"}</span></div>
        <div className="stat"><b>{formatMinutes(totals.minutes)}</b><span>de entrenamiento</span></div>
        <div className="stat"><b>{totals.days}</b><span>{totals.days === 1 ? "día activo" : "días activos"}</span></div>
        <div className="stat"><b>{totals.streak}</b><span>{totals.streak === 1 ? "semana seguida" : "semanas seguidas"}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
        Esta semana: <b style={{ color: "var(--ink)" }}>{thisWeek}</b> de {goal} sesiones. Una semana cuenta cuando llegas a tu objetivo.
      </p>

      <section className="sec">
        <h2>Minutos por semana</h2>
        <div className="bars" role="img" aria-label="Minutos entrenados en las últimas 8 semanas">
          {weeks.map((w, i) => (
            <div key={i} className="bar">
              <span className="bar-val">{w.minutes || ""}</span>
              <i style={{ height: `${Math.max(w.minutes ? 6 : 2, (w.minutes / maxMin) * 100)}%` }} className={i === weeks.length - 1 ? "now" : ""} />
              <span className="bar-lbl">{w.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>{month.title}</h2>
          <div className="row" style={{ gap: 6 }}>
            <button className="mini" aria-label="Mes anterior" onClick={() => setMonthOffset(monthOffset - 1)}>‹</button>
            <button className="mini" aria-label="Mes siguiente" disabled={monthOffset >= 0} onClick={() => setMonthOffset(monthOffset + 1)}>›</button>
          </div>
        </div>
        <div className="cal">
          {WEEKDAYS_SHORT.map((d, i) => <em key={d + i}>{d}</em>)}
          {Array.from({ length: month.lead }).map((_, i) => <span key={"l" + i} />)}
          {month.cells.map((c) => (
            <span key={c.iso} className={c.done ? "on" : ""} aria-label={c.done ? `${c.n}, entrenaste` : String(c.n)}>{c.n}</span>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>{month.count} {month.count === 1 ? "día" : "días"} entrenados este mes.</p>
      </section>

      <section className="sec">
        <h2>Por ejercicio</h2>
        <ul className="list">
          {[...totals.byEx.entries()]
            .filter(([, v]) => v.reps > 0 || v.secs > 0)
            .map(([id, v]) => {
              const ex = exerciseById(id);
              if (!ex) return null;
              return (
                <li key={id} className="li">
                  <span>{ex.name}</span>
                  <b>{v.secs > 0 ? `${v.secs} s (mejor ${v.best} s)` : `${v.reps} repeticiones`}</b>
                </li>
              );
            })}
        </ul>
      </section>

      <section className="sec">
        <h2>Historial</h2>
        <ul className="list">
          {ordered.map(({ h, i }) => (
            <li key={i} className="li col">
              <button className="li-btn" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>
                  <b>{h.title}</b>
                  <small>{longDate(h.date)}</small>
                </span>
                <span className="muted">{formatMinutes(h.minutes)} ›</span>
              </button>
              {open === i && (
                <ul className="detail">
                  {h.results.map((r) => {
                    const ex = exerciseById(r.id);
                    return (
                      <li key={r.id}>
                        <span>{ex?.name ?? r.id}</span>
                        <span>{r.done} {r.unit === "seg" ? "s" : "rep."}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
