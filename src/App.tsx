import { useCallback, useEffect, useState } from "react";
import { IconDumbbell, IconFork, IconHome, IconUser } from "./components/icons";
import type { Session as PlanSession } from "./lib/plan";
import { clearState, defaultState, loadState, saveState } from "./lib/storage";
import type { AppState, Profile as P } from "./lib/types";
import Home from "./screens/Home";
import Menu from "./screens/Menu";
import Onboarding from "./screens/Onboarding";
import Profile from "./screens/Profile";
import Session from "./screens/Session";
import Train from "./screens/Train";

type Tab = "home" | "train" | "menu" | "profile";

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<Tab>("home");
  const [session, setSession] = useState<PlanSession | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => saveState(state), [state]);

  const patch = useCallback((p: Partial<AppState>) => setState((s) => ({ ...s, ...p })), []);

  const profile = state.profile;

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
    { id: "profile", label: "Perfil", icon: <IconUser /> },
  ];

  return (
    <div className="app">
      {tab === "home" && <Home state={state} profile={profile} onStart={setSession} onGoMenu={() => setTab("menu")} />}
      {tab === "train" && <Train profile={profile} onStart={setSession} />}
      {tab === "menu" && <Menu state={state} profile={profile} onChange={patch} />}
      {tab === "profile" && (
        <Profile
          state={state}
          profile={profile}
          onEdit={() => setEditing(true)}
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
