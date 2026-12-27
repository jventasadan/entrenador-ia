import type { Session as AuthSession } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconChart, IconDumbbell, IconFork, IconHome, IconUser } from "./components/icons";
import type { Session as PlanSession } from "./lib/plan";
import { cloudEnabled, isApproved, pullState, pushState, supabase } from "./lib/cloud";
import { clearState, defaultState, hasLocalState, loadState, saveState, setStorageUser } from "./lib/storage";
import type { AppState, Profile as P } from "./lib/types";
import Auth, { NewPassword, Pending } from "./screens/Auth";
import Home from "./screens/Home";
import Intro from "./screens/Intro";
import Menu from "./screens/Menu";
import Onboarding from "./screens/Onboarding";
import Progress from "./screens/Progress";
import Profile from "./screens/Profile";
import Session from "./screens/Session";
import Train from "./screens/Train";

const INTRO_KEY = "entrenador-ia:intro-visto";

type Tab = "home" | "train" | "menu" | "progress" | "profile";

type Account = { userId: string; email: string; onSignOut: () => void };

function Main({ account }: { account: Account | null }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<Tab>("home");
  const [session, setSession] = useState<PlanSession | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => saveState(state), [state]);

  // Con cuenta: copia en la nube (con un pequeño retraso para no enviar cada cambio suelto)
  const latest = useRef(state);
  latest.current = state;
  const dirty = useRef(false);
  useEffect(() => {
    if (!account) return;
    dirty.current = true;
    const t = setTimeout(() => {
      pushState(account.userId, latest.current).then(() => (dirty.current = false)).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [state, account]);
  useEffect(() => {
    if (!account) return;
    const flush = () => {
      if (document.visibilityState === "hidden" && dirty.current) pushState(account.userId, latest.current).catch(() => {});
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, [account]);

  // Presentación de Álex: solo la primera vez (y no si ya había completado el cuestionario)
  const [showIntro, setShowIntro] = useState(() => {
    try {
      if (new URLSearchParams(window.location.search).has("intro")) return true;
      return !state.profile && !localStorage.getItem(INTRO_KEY);
    } catch {
      return false;
    }
  });
  const finishIntro = () => {
    try {
      localStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* sin almacenamiento: se mostrará de nuevo */
    }
    setShowIntro(false);
  };

  const patch = useCallback((p: Partial<AppState>) => setState((s) => ({ ...s, ...p })), []);

  const profile = state.profile;

  if (showIntro) return <Intro onDone={finishIntro} />;

  if (!profile || editing) {
    return (
      <Onboarding
        initial={profile}
        onCancel={profile ? () => setEditing(false) : undefined}
        onDone={(p: P) => {
          setState((s) => ({ ...s, profile: p, menu: { seed: s.menu.seed, swaps: {} }, shopChecked: {} }));
          setEditing(false);
          setTab("home");
        }}
      />
    );
  }

  if (session) {
    return (
      <Session
        session={session}
        profile={profile}
        settings={state.settings}
        onExit={() => setSession(null)}
        onFinish={(entry) => {
          setState((s) => ({ ...s, history: [...s.history, entry] }));
          setSession(null);
          setTab("home");
        }}
      />
    );
  }

  const tabs: { id: Tab; label: string; icon: JSX.Element }[] = [
    { id: "home", label: "Inicio", icon: <IconHome /> },
    { id: "train", label: "Entrenar", icon: <IconDumbbell /> },
    { id: "menu", label: "Menú", icon: <IconFork /> },
    { id: "progress", label: "Progreso", icon: <IconChart /> },
    { id: "profile", label: "Perfil", icon: <IconUser /> },
  ];

  return (
    <div className="app">
      {tab === "home" && <Home state={state} profile={profile} onStart={setSession} onGoMenu={() => setTab("menu")} />}
      {tab === "train" && <Train profile={profile} onStart={setSession} />}
      {tab === "menu" && <Menu state={state} profile={profile} onChange={patch} />}
      {tab === "progress" && <Progress state={state} profile={profile} />}
      {tab === "profile" && (
        <Profile
          state={state}
          profile={profile}
          onEdit={() => setEditing(true)}
          onIntro={() => setShowIntro(true)}
          account={account}
          onSettings={(s) => setState((x) => ({ ...x, settings: { ...x.settings, ...s } }))}
          onReset={() => {
            clearState();
            setState(defaultState());
            setTab("home");
          }}
        />
      )}
      <nav className="tabbar" aria-label="Secciones">
        {tabs.map((t) => (
          <button key={t.id} className="tab" aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Pantalla de acceso: solo entra quien tiene cuenta y ha sido validada. */
function AuthGate() {
  const [session, setSession] = useState<AuthSession | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [ready, setReady] = useState<string | null>(null); // id del usuario cuyos datos ya están cargados
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const auth = supabase().auth;
    auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  const check = useCallback(async () => {
    if (!userId) return;
    setChecking(true);
    setMessage("");
    try {
      const ok = await isApproved(userId);
      setApproved(ok);
      if (!ok) {
        setMessage("Todavía no está validada. Vuelve a probar un poco más tarde.");
        return;
      }
      // Datos de la nube: son la fuente de verdad. Si aún no hay, se sube lo que hubiera en este móvil.
      setStorageUser(userId);
      const cloud = await pullState(userId);
      if (cloud) saveState({ ...defaultState(), ...cloud });
      else if (hasLocalState()) await pushState(userId, loadState());
      setReady(userId);
    } catch {
      setMessage("No he podido comprobarlo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setChecking(false);
    }
  }, [userId]);

  useEffect(() => {
    setApproved(null);
    setReady(null);
    setMessage("");
    if (userId) check();
    else setStorageUser(null);
  }, [userId, check]);

  const signOut = () => {
    supabase().auth.signOut();
  };

  if (session === undefined) return <div className="page" aria-busy="true" />;
  if (recovery && session) return <NewPassword onDone={() => setRecovery(false)} />;
  if (!session) return <Auth />;
  if (ready === session.user.id) {
    return <Main key={session.user.id} account={{ userId: session.user.id, email: session.user.email ?? "", onSignOut: signOut }} />;
  }
  if (approved === false || message) {
    return <Pending email={session.user.email ?? ""} onCheck={check} onSignOut={signOut} checking={checking} message={message} />;
  }
  return <div className="page" aria-busy="true" />;
}

export default function App() {
  return cloudEnabled ? <AuthGate /> : <Main account={null} />;
}
