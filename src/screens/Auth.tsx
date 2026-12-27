import { useState } from "react";
import { CoachAvatar, COACH_NAME } from "../components/Coach";
import { friendlyError, supabase } from "../lib/cloud";

type Mode = "login" | "register" | "forgot";

export default function Auth() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const cleanEmail = email.trim().toLowerCase();
  const emailOk = /^\S+@\S+\.\S+$/.test(cleanEmail);
  const valid =
    emailOk &&
    (mode === "forgot" || password.length >= 8) &&
    (mode !== "register" || (password === password2 && accept));

  const go = (m: Mode) => {
    setMode(m);
    setError("");
    setInfo("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const auth = supabase().auth;
      if (mode === "login") {
        const { error } = await auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
      } else if (mode === "register") {
        const { error } = await auth.signUp({ email: cleanEmail, password });
        if (error) throw error;
        // Si Supabase deja la sesión abierta, la app pasa sola a "pendiente de validación".
      } else {
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await auth.resetPasswordForEmail(cleanEmail, { redirectTo });
        if (error) throw error;
        setInfo("Si ese correo tiene cuenta, te hemos enviado un enlace para crear una contraseña nueva.");
      }
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page auth">
      <div className="auth-head">
        <div className="auth-pic"><CoachAvatar /></div>
        <h1>{mode === "register" ? "Crea tu cuenta" : mode === "forgot" ? "Recupera tu contraseña" : `Hola, soy ${COACH_NAME}`}</h1>
        <p className="muted">
          {mode === "register"
            ? "Tus datos quedan en tu cuenta y nadie más puede verlos."
            : mode === "forgot"
              ? "Te enviamos un enlace al correo."
              : "Entra con tu correo para seguir donde lo dejaste."}
        </p>
      </div>

      <form onSubmit={submit} className="auth-form" noValidate>
        <label className="field">
          <span>Correo electrónico</span>
          <input className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "forgot" && (
          <label className="field">
            <span>Contraseña</span>
            <input className="input" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === "register" && <small className="hint">Mínimo 8 caracteres.</small>}
          </label>
        )}
        {mode === "register" && (
          <>
            <label className="field">
              <span>Repite la contraseña</span>
              <input className="input" type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
              {password2 && password !== password2 && <small className="hint">No coinciden.</small>}
            </label>
            <label className="check">
              <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
              <span>
                Acepto que se guarden en un servidor los datos que dé a la app (edad, peso, altura, objetivos y entrenamientos) para poder entrar desde mi cuenta. El vídeo de la cámara nunca se envía.
              </span>
            </label>
            <p className="notice info">Después de registrarte, tu cuenta debe ser validada antes de poder usarla.</p>
          </>
        )}

        {error && <p className="notice err" role="alert">{error}</p>}
        {info && <p className="notice info" role="status">{info}</p>}

        <button className="btn" type="submit" disabled={!valid || busy}>
          {busy ? "Un momento…" : mode === "login" ? "Entrar" : mode === "register" ? "Crear cuenta" : "Enviar enlace"}
        </button>
      </form>

      <div className="auth-links">
        {mode === "login" && (
          <>
            <button className="link" onClick={() => go("register")}>Crear una cuenta</button>
            <button className="link" onClick={() => go("forgot")}>He olvidado mi contraseña</button>
          </>
        )}
        {mode !== "login" && <button className="link" onClick={() => go("login")}>Ya tengo cuenta</button>}
      </div>
    </div>
  );
}

export function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || busy) return;
    setBusy(true);
    setError("");
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) setError(friendlyError(error.message));
    else onDone();
  };

  return (
    <div className="page auth">
      <div className="auth-head">
        <h1>Nueva contraseña</h1>
        <p className="muted">Elige una contraseña nueva para tu cuenta.</p>
      </div>
      <form onSubmit={submit} className="auth-form">
        <label className="field">
          <span>Contraseña nueva</span>
          <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <small className="hint">Mínimo 8 caracteres.</small>
        </label>
        {error && <p className="notice err" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={password.length < 8 || busy}>{busy ? "Un momento…" : "Guardar"}</button>
      </form>
    </div>
  );
}

export function Pending({ email, onCheck, onSignOut, checking, message }: { email: string; onCheck: () => void; onSignOut: () => void; checking: boolean; message: string }) {
  return (
    <div className="page auth">
      <div className="auth-head">
        <div className="auth-pic"><CoachAvatar /></div>
        <h1>Cuenta pendiente de validación</h1>
        <p className="muted">
          Hemos recibido tu alta con <b>{email}</b>. Cada cuenta se valida a mano antes de usarla. En cuanto esté lista podrás entrar.
        </p>
      </div>
      {message && <p className="notice info" role="status">{message}</p>}
      <div className="auth-form">
        <button className="btn" onClick={onCheck} disabled={checking}>{checking ? "Comprobando…" : "Comprobar si ya está lista"}</button>
        <button className="btn ghost" onClick={onSignOut}>Cerrar sesión</button>
      </div>
    </div>
  );
}
