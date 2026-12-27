import { exerciseById } from "../data/exercises";
import { COACH_NAME } from "../components/Coach";
import { calorieTarget } from "../lib/menu";
import { GENERAL_DISCLAIMER } from "../lib/safety";
import type { AppState, Profile as P, Settings } from "../lib/types";

const GOAL: Record<P["goal"], string> = { lose: "Bajar de peso", tone: "Tonificar", strength: "Ganar fuerza", energy: "Tener más energía" };

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <li>
      <label className="item" style={{ cursor: "pointer" }}>
        <span className="grow">
          <b>{label}</b>
          {hint && <small>{hint}</small>}
        </span>
        <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} style={{ width: 24, height: 24, accentColor: "var(--coral)" }} />
      </label>
    </li>
  );
}

export default function Profile({
  state,
  profile,
  onEdit,
  onSettings,
  onReset,
  onIntro,
  account,
}: {
  state: AppState;
  profile: P;
  onEdit: () => void;
  onSettings: (s: Partial<Settings>) => void;
  onReset: () => void;
  onIntro: () => void;
  account: { email: string; onSignOut: () => void } | null;
}) {
  const s = state.settings;
  const kcal = calorieTarget(profile).kcal;
  const recent = [...state.history].reverse().slice(0, 6);

  return (
    <div className="page">
      <h1 style={{ fontSize: 30, marginBottom: 4 }}>{profile.name}</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        {GOAL[profile.goal]}, {profile.daysPerWeek} días por semana, {profile.minutes} minutos por sesión.
      </p>
      <button className="btn ghost" onClick={onEdit}>Cambiar mis respuestas</button>

      <section className="sec">
        <h2>Ajustes</h2>
        <ul className="list">
          <Toggle label={`Voz de ${COACH_NAME}`} hint="Si la quitas, verás solo los textos." on={s.voice} onChange={(v) => onSettings({ voice: v })} />
          <Toggle label="Cámara frontal" hint="Si la apagas, se usa la trasera." on={s.frontCamera} onChange={(v) => onSettings({ frontCamera: v })} />
          <Toggle label="Ver el esqueleto" hint="Dibuja los puntos del cuerpo en tu imagen." on={s.skeleton} onChange={(v) => onSettings({ skeleton: v })} />
          <Toggle label="Modo ajuste" hint="Muestra los ángulos en pantalla para afinar los ejercicios." on={s.tuning} onChange={(v) => onSettings({ tuning: v })} />
        </ul>
      </section>

      <section className="sec">
        <h2>Últimas sesiones</h2>
        {recent.length === 0 ? (
          <p className="muted">Todavía no has terminado ninguna sesión.</p>
        ) : (
          <ul className="list">
            {recent.map((h, i) => (
              <li key={h.date + i}>
                <div className="item">
                  <span className="grow">
                    <b>{h.title}</b>
                    <small>
                      {new Date(h.date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}, {h.minutes} min
                    </small>
                    <small style={{ display: "block" }}>
                      {h.results.map((r) => `${exerciseById(r.id)?.name ?? r.id}: ${r.done} ${r.unit === "seg" ? "s" : "rep."}`).join(", ")}
                    </small>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sec">
        <h2>Sobre la app</h2>
        <p className="notice info" style={{ marginBottom: 10 }}>{GENERAL_DISCLAIMER}</p>
        <p className="muted" style={{ fontSize: 14 }}>
          {COACH_NAME} es un entrenador creado con inteligencia artificial. La cámara se procesa en tu móvil y el vídeo no se envía a ningún sitio. Tu objetivo orientativo de {kcal.toLocaleString("es-ES")} kcal diarias es una estimación, no una pauta médica. Versión de pruebas.
        </p>
      </section>

      {account && (
        <section className="sec acct">
          <h2>Tu cuenta</h2>
          <p className="muted">Has entrado como <b style={{ color: "var(--ink)" }}>{account.email}</b>. Tus datos son solo tuyos y se guardan en tu cuenta.</p>
          <button className="btn ghost" onClick={account.onSignOut}>Cerrar sesión</button>
        </section>
      )}

      <section className="sec">
        <button className="link" onClick={onIntro}>
          Ver la presentación de Álex
        </button>
        <button className="link" onClick={() => { if (window.confirm("¿Borrar tu perfil, tu historial y tus ajustes de este móvil?")) onReset(); }}>
          Borrar mis datos
        </button>
      </section>
    </div>
  );
}
