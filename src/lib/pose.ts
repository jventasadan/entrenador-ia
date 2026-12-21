// Cálculo de medidas del cuerpo a partir de los 33 puntos de MediaPipe Pose.
// Todo es 2D. Las x se escalan por el formato del vídeo para que los ángulos no se deformen.

export type Metric =
  | "kneeAngle" // ángulo cadera-rodilla-tobillo del lado mejor visible
  | "kneeAngleMin" // la rodilla más doblada de las dos (zancada)
  | "elbowAngle" // ángulo hombro-codo-muñeca
  | "hipAngle" // ángulo hombro-cadera-rodilla
  | "torsoLean" // inclinación del tronco respecto a la vertical
  | "heelLift" // elevación del talón, % de la altura del cuerpo
  | "kneeAnkleRatio" // distancia entre rodillas / distancia entre tobillos
  | "wristChestDistance" // % de la longitud del tronco
  | "wristOverhead" // muñecas por encima de los hombros, % del tronco
  | "elbowDrift" // codo adelantado respecto al hombro, % del tronco
  | "hipDrop" // cadera por debajo (+) o por encima (-) de la línea hombro-tobillo, %
  | "bodyHorizontal"; // 0 = cuerpo horizontal, 1 = vertical

export type Metrics = Partial<Record<Metric, number>>;

export type Pt = { x: number; y: number; v: number };
export type RawLandmark = { x: number; y: number; z?: number; visibility?: number };

const L = { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, foot: 31 };
const R = { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, foot: 32 };

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });

export function angle(a: Pt, b: Pt, c: Pt): number {
  const abx = a.x - b.x, aby = a.y - b.y, cbx = c.x - b.x, cby = c.y - b.y;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (!mag) return 180;
  const cos = Math.min(1, Math.max(-1, (abx * cbx + aby * cby) / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function computeMetrics(raw: RawLandmark[], aspect: number): Metrics | null {
  if (!raw || raw.length < 33) return null;
  const p: Pt[] = raw.map((l) => ({ x: l.x * aspect, y: l.y, v: l.visibility ?? 0 }));
  const vis = (ids: number[]) => ids.reduce((s, i) => s + p[i].v, 0) / ids.length;

  const side = (ids: (s: typeof L) => number[]) => (vis(ids(L)) >= vis(ids(R)) ? L : R);
  const leg = side((s) => [s.hip, s.knee, s.ankle]);
  const arm = side((s) => [s.shoulder, s.elbow, s.wrist]);
  const body = side((s) => [s.shoulder, s.hip, s.knee, s.ankle]);

  const m: Metrics = {};
  const legOk = vis([leg.hip, leg.knee, leg.ankle]) > 0.5;
  const armOk = vis([arm.shoulder, arm.elbow, arm.wrist]) > 0.5;
  const bodyOk = vis([body.shoulder, body.hip, body.ankle]) > 0.5;

  if (legOk) {
    m.kneeAngle = angle(p[leg.hip], p[leg.knee], p[leg.ankle]);
    const bodyHeight = bodyOk ? dist(p[body.shoulder], p[body.ankle]) || 1 : 1;
    m.heelLift = ((p[leg.foot].y - p[leg.heel].y) / bodyHeight) * 100;
  }

  const angles: number[] = [];
  for (const s of [L, R]) {
    if (vis([s.hip, s.knee, s.ankle]) > 0.5) angles.push(angle(p[s.hip], p[s.knee], p[s.ankle]));
  }
  if (angles.length) m.kneeAngleMin = Math.min(...angles);

  if (armOk) {
    m.elbowAngle = angle(p[arm.shoulder], p[arm.elbow], p[arm.wrist]);
  }

  if (vis([body.shoulder, body.hip, body.knee]) > 0.5) {
    m.hipAngle = angle(p[body.shoulder], p[body.hip], p[body.knee]);
  }

  if (vis([body.shoulder, body.hip]) > 0.5) {
    const dx = Math.abs(p[body.shoulder].x - p[body.hip].x);
    const dy = p[body.hip].y - p[body.shoulder].y;
    m.torsoLean = (Math.atan2(dx, dy) * 180) / Math.PI;
    const torso = dist(p[body.shoulder], p[body.hip]) || 1;
    if (armOk) {
      m.elbowDrift = (Math.abs(p[arm.elbow].x - p[arm.shoulder].x) / torso) * 100;
    }
  }

  const bothLegs = vis([L.knee, R.knee, L.ankle, R.ankle]) > 0.5;
  const ankleGap = Math.abs(p[L.ankle].x - p[R.ankle].x);
  if (bothLegs && ankleGap > 0.02) {
    m.kneeAnkleRatio = Math.abs(p[L.knee].x - p[R.knee].x) / ankleGap;
  }

  if (vis([L.shoulder, R.shoulder, L.hip, R.hip]) > 0.5) {
    const shoulders = mid(p[L.shoulder], p[R.shoulder]);
    const hips = mid(p[L.hip], p[R.hip]);
    const torso = dist(shoulders, hips) || 1;
    const wrists = [L.wrist, R.wrist].filter((i) => p[i].v > 0.4).map((i) => p[i]);
    if (wrists.length) {
      const w = wrists.length === 2 ? mid(wrists[0], wrists[1]) : wrists[0];
      const chest = { x: shoulders.x + 0.25 * (hips.x - shoulders.x), y: shoulders.y + 0.25 * (hips.y - shoulders.y), v: 1 };
      m.wristChestDistance = (dist(w, chest) / torso) * 100;
      m.wristOverhead = ((shoulders.y - w.y) / torso) * 100;
    }
  }

  if (bodyOk) {
    const S = p[body.shoulder];
    const A = p[body.ankle];
    const H = p[body.hip];
    const len = dist(S, A) || 1;
    m.bodyHorizontal = Math.abs(A.y - S.y) / len;
    if (Math.abs(A.x - S.x) > 0.05) {
      const lineY = S.y + ((A.y - S.y) * (H.x - S.x)) / (A.x - S.x);
      m.hipDrop = ((H.y - lineY) / len) * 100;
    }
  }

  return Object.keys(m).length ? m : null;
}
