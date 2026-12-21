import { useMemo, useState } from "react";
import { IconSwap } from "../components/icons";
import { Sheet } from "../components/ui";
import { recipeById, type Recipe } from "../data/recipes";
import { DAY_NAMES, SLOT_LABEL, buildWeek, methodOf, nextCandidate, scaledIngredients, shoppingList, type SlotKey } from "../lib/menu";
import { weekdayIndex } from "../lib/plan";
import { menuBlockReason } from "../lib/safety";
import type { AppState, Profile } from "../lib/types";

export default function Menu({ state, profile, onChange }: { state: AppState; profile: Profile; onChange: (patch: Partial<AppState>) => void }) {
  const blocked = menuBlockReason(profile);
  const [tab, setTab] = useState<"menu" | "shop">("menu");
  const [day, setDay] = useState(weekdayIndex());
  const [open, setOpen] = useState<{ recipe: Recipe; factor: number } | null>(null);

  const week = useMemo(() => (blocked ? null : buildWeek(profile, state.menu.seed, state.menu.swaps)), [blocked, profile, state.menu]);
  const shop = useMemo(() => (week ? shoppingList(week, profile) : []), [week, profile]);

  if (blocked || !week) {
    return (
      <div className="page">
        <h1 style={{ fontSize: 30, marginBottom: 16 }}>Menú</h1>
        <p className="notice info">{blocked}</p>
      </div>
    );
  }

  const plan = week.days[day];
  const swap = (slot: SlotKey, currentId: string | null) => {
    const nextId = nextCandidate(slot, currentId, profile);
    if (!nextId) return;
    onChange({ menu: { ...state.menu, swaps: { ...state.menu.swaps, [`${day}-${slot}`]: nextId } } });
  };
  const regenerate = () => onChange({ menu: { seed: state.menu.seed + 1, swaps: {} }, shopChecked: {} });

  const shopKey = (k: string) => `${state.menu.seed}:${k}`;
  const toggle = (k: string) => onChange({ shopChecked: { ...state.shopChecked, [shopKey(k)]: !state.shopChecked[shopKey(k)] } });
  const copyList = () => {
    const text = shop.map((g) => `${g.category}\n${g.items.map((i) => `- ${i.qty} ${i.name}`).join("\n")}`).join("\n\n");
    navigator.clipboard?.writeText(text).catch(() => {});
  };

  return (
    <div className="page">
      <h1 style={{ fontSize: 30, marginBottom: 6 }}>Menú</h1>
      <p className="muted" style={{ marginBottom: 14 }}>
        Unas {week.target.toLocaleString("es-ES")} kcal al día, orientativas, con raciones ajustadas a tu objetivo.
      </p>

      <div className="seg" role="group" aria-label="Vista">
        <button aria-pressed={tab === "menu"} onClick={() => setTab("menu")}>Menú de la semana</button>
        <button aria-pressed={tab === "shop"} onClick={() => setTab("shop")}>Lista de la compra</button>
      </div>

      {week.missing.length > 0 && (
        <p className="notice" style={{ marginBottom: 14 }}>
          No tengo recetas para {week.missing.map((s) => SLOT_LABEL[s].toLowerCase()).join(" ni ")} con tus filtros (alergias, dieta, aparatos o tiempo). Puedes cambiar tus respuestas en Perfil, por ejemplo dando más tiempo para cocinar.
        </p>
      )}

      {tab === "menu" && (
        <>
          <div className="days" role="group" aria-label="Día de la semana">
            {DAY_NAMES.map((n, i) => (
              <button key={n} className="dchip" aria-pressed={day === i} onClick={() => setDay(i)}>{n}</button>
            ))}
          </div>
          <ul className="list">
            {plan.meals.map((m) => {
              const r = m.recipeId ? recipeById(m.recipeId) : null;
              const method = r ? methodOf(r, profile) : null;
              return (
                <li key={m.slot} className="meal">
                  <button className="item" style={{ padding: 0, alignItems: "flex-start" }} disabled={!r} onClick={() => r && setOpen({ recipe: r, factor: plan.factor })}>
                    <span className="grow">
                      <span className="slot">{SLOT_LABEL[m.slot]}</span>
                      <span className="name" style={{ display: "block" }}>{r ? r.name : "Sin receta disponible"}</span>
                      {r && method && (
                        <span className="row" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                          <span className="pill">{method.minutes} min</span>
                          <span className="pill">{Math.round(r.kcal * plan.factor)} kcal</span>
                          {method.viaAirfryer && <span className="pill air">Freidora de aire</span>}
                        </span>
                      )}
                    </span>
                  </button>
                  <button className="iconbtn" style={{ background: "var(--mist)", color: "var(--ink)", flex: "none" }} aria-label={`Cambiar ${SLOT_LABEL[m.slot].toLowerCase()}`} onClick={() => swap(m.slot, m.recipeId)}>
                    <IconSwap />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="muted" style={{ marginTop: 12 }}>Total del día: unas {plan.kcal.toLocaleString("es-ES")} kcal.</p>
          <div style={{ marginTop: 18 }}>
            <button className="btn ghost" onClick={regenerate}>Generar otra semana</button>
          </div>
        </>
      )}

      {tab === "shop" && (
        <div className="shop">
          <p className="muted">Para 7 días y {profile.people === 1 ? "1 persona" : `${profile.people} personas`}. Las cantidades están redondeadas.</p>
          {shop.map((g) => (
            <section key={g.category}>
              <h3>{g.category}</h3>
              {g.items.map((it) => {
                const checked = !!state.shopChecked[shopKey(it.key)];
                return (
                  <label key={it.key} className={`shopitem ${checked ? "done" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(it.key)} />
                    <span>{it.name}</span>
                    <b>{it.qty}</b>
                  </label>
                );
              })}
            </section>
          ))}
          <div style={{ marginTop: 18 }}>
            <button className="btn ghost" onClick={copyList}>Copiar la lista</button>
          </div>
        </div>
      )}

      <p className="muted" style={{ marginTop: 22, fontSize: 14 }}>
        Versión de pruebas: las recetas y los valores nutricionales son aproximados y están pendientes de revisión por un dietista-nutricionista. No sustituyen el consejo de un profesional.
      </p>

      {open && <RecipeSheet recipe={open.recipe} factor={open.factor} profile={profile} onClose={() => setOpen(null)} />}
    </div>
  );
}

function RecipeSheet({ recipe, factor, profile, onClose }: { recipe: Recipe; factor: number; profile: Profile; onClose: () => void }) {
  const method = methodOf(recipe, profile);
  const ings = scaledIngredients(recipe, factor, profile.people);
  return (
    <Sheet onClose={onClose}>
      <h2>{recipe.name}</h2>
      <p className="row" style={{ gap: 6, margin: "10px 0", flexWrap: "wrap" }}>
        <span className="pill">{method.minutes} min</span>
        <span className="pill">{Math.round(recipe.kcal * factor)} kcal por ración</span>
        <span className="pill">{Math.round(recipe.protein * factor)} g de proteína</span>
        {method.viaAirfryer && <span className="pill air">Con freidora de aire</span>}
      </p>
      <h3 style={{ fontSize: 18, marginTop: 14 }}>Ingredientes{profile.people > 1 ? ` para ${profile.people} personas` : ""}</h3>
      <ul className="ing">
        {ings.map((i) => (
          <li key={i.key}><span>{i.name}</span><b>{i.qty}</b></li>
        ))}
      </ul>
      <p className="muted" style={{ fontSize: 14, marginBottom: 6 }}>Sal, pimienta y especias al gusto.</p>
      <h3 style={{ fontSize: 18, margin: "14px 0 8px" }}>Preparación</h3>
      <ol className="steps">
        {method.steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
      {recipe.tip && <p className="notice info" style={{ marginTop: 12 }}>{recipe.tip}</p>}
      <button className="btn" style={{ marginTop: 18 }} onClick={onClose}>Cerrar</button>
    </Sheet>
  );
}
