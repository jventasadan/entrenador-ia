import { COMMON_PHRASES, type Exercise, type Rule } from "../data/exercises";
import type { Metrics } from "./pose";
import type { Level } from "./types";

export type EngineEvent =
  | { type: "rep"; count: number }
  | { type: "seconds"; value: number }
  | { type: "say"; text: string; kind: "correction" | "motivation" | "info" }
  | { type: "done" };

export type Target = { reps?: number; seconds?: number };

const PERSIST_REPS = 14; // fotogramas seguidos con fallo antes de avisar
const PERSIST_HOLD = 30;
const COOLDOWN_MS = 6000;
const HOLD_COOLDOWN_MS = 10000;
const TOLERANCE = 0.2; // margen extra sobre cada límite antes de considerar fallo
const REACH_LENIENCY = 0.92; // se acepta la repetición aunque no llegue del todo

export type Engine = ReturnType<typeof createEngine>;

export function createEngine(ex: Exercise, level: Level, target: Target, rand: () => number = Math.random) {
  const pick = (list: string[] | undefined) => (list && list.length ? list[Math.floor(rand() * list.length)] : "");
  const phrase = (key: string) => pick(ex.phrases[key]) || key;

  let count = 0;
  let seconds = 0;
  let done = false;
  let hint = "";
  let debug = "";
  let lastSpoken = -1e9;

  // modo repeticiones
  let phase: "rest" | "active" = "rest";
  let f = 0;
  let first = true;
  let maxF = 0;
  let corrections = 0;
  let extremes: Record<string, number> = {};
  let bad: Record<string, number> = {};
  let flagged: Record<string, boolean> = {};
  let prevFlagged: Record<string, boolean> = {};

  // modo aguante
  let lastT = 0;
  let lastWholeSecond = 0;
  let halfSaid = false;

  // modo guiado
  let guidedStart = -1;
  let guidedNext = 0;

  const cfg = ex.count;
  const peak = cfg ? (level === "beginner" && cfg.beginnerPeak ? cfg.beginnerPeak : cfg.peak) : 0;
  const goalReps = target.reps ?? 0;
  const goalSeconds = target.seconds ?? 0;

  const watchRules = ex.rules.filter((r): r is Extract<Rule, { kind: "watch" }> => r.kind === "watch");
  const reachRules = ex.rules.filter((r): r is Extract<Rule, { kind: "reach" }> => r.kind === "reach");

  const isBad = (r: Extract<Rule, { kind: "watch" }>, v: number) => {
    const margin = Math.abs(r.value) * TOLERANCE;
    return r.bad === "above" ? v > r.value + margin : v < r.value - margin;
  };

  function updateWatch(m: Metrics, persist: number) {
    for (const r of watchRules) {
      const v = m[r.metric];
      if (v === undefined) continue;
      bad[r.id] = isBad(r, v) ? (bad[r.id] ?? 0) + 1 : 0;
    }
    return watchRules
      .filter((r) => (bad[r.id] ?? 0) >= persist)
      .sort((a, b) => a.priority - b.priority)[0];
  }

  function updateReps(m: Metrics | null, now: number): EngineEvent[] {
    const events: EngineEvent[] = [];
    if (!cfg) return events;
    const raw = m?.[cfg.metric];
    if (raw === undefined || !m) {
      hint = "No te veo bien. Colócate de cuerpo entero frente a la cámara.";
      return events;
    }
    hint = "";
    const fr = (raw - cfg.rest) / (peak - cfg.rest);
    f = first ? fr : f * 0.5 + fr * 0.5;
    first = false;
    debug = `${cfg.metric} ${raw.toFixed(0)}  progreso ${(f * 100).toFixed(0)}%`;

    if (phase === "rest") {
      if (f > 0.3) {
        phase = "active";
        maxF = f;
        extremes = {};
        bad = {};
        flagged = {};
        corrections = 0;
      } else {
        return events;
      }
    }

    maxF = Math.max(maxF, f);
    for (const r of reachRules) {
      const v = m[r.metric];
      if (v === undefined) continue;
      const cur = extremes[r.id];
      extremes[r.id] = cur === undefined ? v : r.goal === "atMost" ? Math.min(cur, v) : Math.max(cur, v);
    }

    const active = updateWatch(m, PERSIST_REPS);
    if (active) flagged[active.id] = true;
    // Solo se corrige si el mismo fallo se repite en dos repeticiones seguidas
    if (active && prevFlagged[active.id] && corrections < 1 && now - lastSpoken > COOLDOWN_MS) {
      events.push({ type: "say", text: phrase(active.phrase), kind: "correction" });
      corrections += 1;
      bad[active.id] = 0;
      lastSpoken = now;
    }

    if (f < 0.12) {
      phase = "rest";
      prevFlagged = flagged;
      const canSpeak = now - lastSpoken > 1500;
      if (cfg && maxF < cfg.minFraction * REACH_LENIENCY) {
        if (canSpeak) {
          events.push({ type: "say", text: phrase(cfg.tooShort), kind: "correction" });
          lastSpoken = now;
        }
        return events;
      }
      const failed = reachRules
        .filter((r) => {
          const v = extremes[r.id];
          if (v === undefined) return false;
          const m2 = Math.abs(r.value) * 0.1;
          return r.goal === "atMost" ? v > r.value + m2 : v < r.value - m2;
        })
        .sort((a, b) => a.priority - b.priority)[0];
      if (failed) {
        if (canSpeak) {
          events.push({ type: "say", text: phrase(failed.phrase), kind: "correction" });
          lastSpoken = now;
        }
        return events;
      }
      count += 1;
      events.push({ type: "rep", count });
      if (count >= goalReps) {
        done = true;
        events.push({ type: "done" });
      } else if (count === goalReps - 1) {
        events.push({ type: "say", text: pick(COMMON_PHRASES.last), kind: "motivation" });
        lastSpoken = now;
      } else if (count % 3 === 0) {
        events.push({ type: "say", text: pick(COMMON_PHRASES.motivation), kind: "motivation" });
        lastSpoken = now;
      }
    }
    return events;
  }

  function updateHold(m: Metrics | null, now: number): EngineEvent[] {
    const events: EngineEvent[] = [];
    const inPos = !!m && m.bodyHorizontal !== undefined && m.bodyHorizontal < 0.4;
    if (!m || !inPos) {
      hint = "Colócate en plancha, de lado a la cámara, y que se te vea de la cabeza a los pies.";
      lastT = 0;
      return events;
    }
    hint = "";
    const dt = lastT ? Math.min((now - lastT) / 1000, 0.25) : 0;
    lastT = now;
    seconds += dt;
    debug = `cadera ${m.hipDrop?.toFixed(1) ?? "-"}  tiempo ${seconds.toFixed(1)} s`;

    const whole = Math.floor(seconds);
    if (whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      events.push({ type: "seconds", value: whole });
    }

    const active = updateWatch(m, PERSIST_HOLD);
    if (active && now - lastSpoken > HOLD_COOLDOWN_MS) {
      events.push({ type: "say", text: phrase(active.phrase), kind: "correction" });
      bad[active.id] = 0;
      lastSpoken = now;
    } else if (!halfSaid && seconds >= goalSeconds / 2 && now - lastSpoken > 2000) {
      halfSaid = true;
      events.push({ type: "say", text: pick(COMMON_PHRASES.holdHalf), kind: "motivation" });
      lastSpoken = now;
    }

    if (seconds >= goalSeconds) {
      done = true;
      events.push({ type: "done" });
    }
    return events;
  }

  function tickGuided(now: number): EngineEvent[] {
    const events: EngineEvent[] = [];
    if (!ex.guided || done) return events;
    if (guidedStart < 0) {
      guidedStart = now;
      guidedNext = now + 3000;
      events.push({ type: "say", text: "Empezamos. Sigue mi ritmo, despacio.", kind: "info" });
      return events;
    }
    if (now >= guidedNext) {
      const cue = ex.guided.cues[count % ex.guided.cues.length];
      count += 1;
      guidedNext = now + ex.guided.repSeconds * 1000;
      events.push({ type: "rep", count });
      if (count >= goalReps) {
        done = true;
        events.push({ type: "done" });
      } else {
        const extra = count === goalReps - 1 ? " ¡Última!" : "";
        events.push({ type: "say", text: cue + extra, kind: "info" });
      }
    }
    return events;
  }

  return {
    update(m: Metrics | null, now: number): EngineEvent[] {
      if (done) return [];
      if (ex.mode === "hold") return updateHold(m, now);
      if (ex.mode === "reps") return updateReps(m, now);
      return [];
    },
    tick(now: number): EngineEvent[] {
      return ex.mode === "guided" ? tickGuided(now) : [];
    },
    get count() { return count; },
    get seconds() { return Math.floor(seconds); },
    get done() { return done; },
    get hint() { return hint; },
    get debug() { return debug; },
    get goal() { return ex.mode === "hold" ? goalSeconds : goalReps; },
  };
}
