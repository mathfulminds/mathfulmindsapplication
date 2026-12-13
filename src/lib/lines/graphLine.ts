// Graphing a line (see docs/graphing-lines-design.md): y = mx + b, a flat or
// vertical line, or one written like 2x + y = 5 that is solved for y first.
// The student names m and b, then taps b on the y-axis, the rise, and the
// run, and the line is drawn. The slope is blue and b is red, in the
// equation and on the graph.

import type { Axis } from "@/lib/graph/scale";
import { slopeTex } from "@/lib/skills/slope";

export type Pt = { x: number; y: number };
export const GRID: Axis = { min: -10, max: 10, step: 1, labelStep: 1 };
export const M_BLUE = "#2e6fa3"; // var(--blue)
export const B_RED = "#e2574c"; // var(--coral)

// Ax + By = C, as written before y is alone
export type Standard = { A: number; B: number; C: number };
export type LineProblem =
  | { kind: "slope"; p: number; q: number; b: number; start?: Standard } // m = p/q in lowest terms, q > 0
  | { kind: "flat"; k: number } // y = k
  | { kind: "vertical"; k: number }; // x = k

const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = <T,>(xs: readonly T[]): T => xs[randInt(0, xs.length - 1)];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

// ---------- writing the equation ----------

const paint = (on: boolean, color: string, tex: string) => (on ? `\\textcolor{${color}}{${tex}}` : tex);
// m as it's written in front of x: "2", "-", "", "-\frac{2}{3}"
function mCoef(p: number, q: number): string {
  if (q === 1) return p === 1 ? "" : p === -1 ? "-" : `${p}`;
  return `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`;
}
// the slope as a number: 2, -1, -\frac{2}{3}
export const mValue = (p: number, q: number) => (q === 1 ? `${p}` : `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`);

// y = mx + b, with m blue once it's named and b red once it's named
export function slopeInterceptTex(p: number, q: number, b: number, colors: { m?: boolean; b?: boolean } = {}): string {
  const m = mCoef(p, q);
  const bPart = b === 0 ? "" : ` ${paint(!!colors.b, B_RED, `${b < 0 ? "-" : "+"} ${Math.abs(b)}`)}`;
  // (a slope of 1 or -1 has no number to color, so its x is colored with it)
  const mx = m === "" || m === "-" ? paint(!!colors.m, M_BLUE, `${m}x`) : `${paint(!!colors.m, M_BLUE, m)}x`;
  return `y = ${mx}${bPart}`;
}

// a term with its coefficient: "2x", "-x", "x"
const term = (c: number, v: string) => `${c === 1 ? "" : c === -1 ? "-" : c}${v}`;
// a term after another one: "+ 3y", "- y"
const nextTerm = (c: number, v: string) => `${c < 0 ? "-" : "+"} ${term(Math.abs(c), v)}`;
export const standardTex = ({ A, B, C }: Standard) => `${term(A, "x")} ${nextTerm(B, "y")} = ${C}`;
// after the x term moves: "-2y = -3x + 6"
const movedTex = ({ A, B, C }: Standard) => `${term(B, "y")} = ${term(-A, "x")}${C === 0 ? "" : ` ${C < 0 ? "-" : "+"} ${Math.abs(C)}`}`;

// The work that gets y alone, written the way the other skills write it:
// what's done to both sides under each side, then the new line. Each row
// shows once its step is answered (stage 1: the x term moved, stage 2:
// both sides divided).
export type WorkRow = { left: string; right: string; kind: "line" | "op" | "answer"; stage: number };
export function solveWork(s: Standard): WorkRow[] {
  const { A, B, C } = s;
  const yTerm = term(B, "y");
  const moved = `${term(-A, "x")}${C === 0 ? "" : ` ${C < 0 ? "-" : "+"} ${Math.abs(C)}`}`;
  const op = A > 0 ? `-${term(A, "x")}` : `+${term(-A, "x")}`;
  const rows: WorkRow[] = [
    { left: `${term(A, "x")} ${nextTerm(B, "y")}`, right: `${C}`, kind: "line", stage: 0 },
    { left: op, right: op, kind: "op", stage: 1 },
    { left: yTerm, right: moved, kind: B === 1 ? "answer" : "line", stage: 1 },
  ];
  if (B !== 1) {
    const p = -A / B;
    const b = C / B;
    rows.push({ left: `\\frac{${yTerm}}{${B}}`, right: `\\frac{${moved}}{${B}}`, kind: "op", stage: 2 });
    // (p/B may not be in lowest terms as A/B: write it from the line itself)
    const g = gcd(Math.round(p * Math.abs(B)), Math.abs(B));
    rows.push({ left: "y", right: slopeInterceptTex(Math.round(p * Math.abs(B)) / g, Math.abs(B) / g, b).replace(/^y = /, ""), kind: "answer", stage: 2 });
  }
  return rows;
}

export function equationTex(prob: LineProblem): string {
  if (prob.kind === "flat") return `y = ${prob.k}`;
  if (prob.kind === "vertical") return `x = ${prob.k}`;
  return prob.start ? standardTex(prob.start) : slopeInterceptTex(prob.p, prob.q, prob.b);
}

// ---------- the steps ----------

export type Choice = { prompt: string; right: string; wrong: string[]; why: string };
export type TapTarget = "b" | "rise" | "run" | "flatOther" | "cross" | "verticalOther";
export type Step =
  | ({ kind: "choice"; role: "move" | "divide" | "m" | "b" | "slope"; line?: string } & Choice) // line: the equation it writes
  | { kind: "tap"; target: TapTarget; prompt: string };

const uniq = (right: string, xs: string[]) => [...new Set(xs.filter((x) => x !== right))].slice(0, 2);
const num = (v: number | string) => `$${v}$`;

export const PROMPTS: Record<TapTarget, string> = {
  b: "Click or tap the y-intercept, b, on the y-axis.",
  rise: "Move up or down by the rise.",
  run: "Now click or tap to the right by the run.",
  flatOther: "Click or tap any other point at the same level as b.",
  cross: "Click or tap where the line crosses the x-axis.",
  verticalOther: "Click or tap any other point straight up or down from it.",
};

export function lineSteps(prob: LineProblem): Step[] {
  if (prob.kind === "flat") {
    const k = prob.k;
    return [
      {
        kind: "choice",
        role: "slope",
        prompt: "What is the slope?",
        right: "$0$",
        wrong: uniq("$0$", ["undefined", num(k), num(-k), "$1$"]),
        why: `$y = ${k}$ is the same as $y = 0x ${k < 0 ? "-" : "+"} ${Math.abs(k)}$, so the slope is $0$ and $b = ${k}$. The line is flat.`,
      },
      { kind: "tap", target: "b", prompt: PROMPTS.b },
      { kind: "tap", target: "flatOther", prompt: PROMPTS.flatOther },
    ];
  }
  if (prob.kind === "vertical") {
    const k = prob.k;
    return [
      {
        kind: "choice",
        role: "slope",
        prompt: "What is the slope?",
        right: "undefined",
        wrong: uniq("undefined", ["$0$", num(k), num(-k)]),
        why: `Every point on $x = ${k}$ has $x = ${k}$, so the line goes straight up and down. Its slope is undefined, and it doesn't cross the y-axis.`,
      },
      { kind: "tap", target: "cross", prompt: PROMPTS.cross },
      { kind: "tap", target: "verticalOther", prompt: PROMPTS.verticalOther },
    ];
  }

  const { p, q, b } = prob;
  const steps: Step[] = [];
  const m = mValue(p, q);
  const final = slopeInterceptTex(p, q, b);

  // ---------- solve for y first ----------
  if (prob.start) {
    const s = prob.start;
    const { A, B } = s;
    const absA = term(Math.abs(A), "x");
    const right = A > 0 ? `Subtract $${absA}$ from both sides` : `Add $${absA}$ to both sides`;
    const opposite = A > 0 ? `Add $${absA}$ to both sides` : `Subtract $${absA}$ from both sides`;
    steps.push({
      kind: "choice",
      role: "move",
      prompt: "To get y alone, what do you do first?",
      right,
      wrong: uniq(right, [opposite, B !== 1 ? `Divide both sides by $${B}$` : `Subtract $${s.C}$ from both sides`, `Divide both sides by $${A}$`]),
      why: `${A > 0 ? "Subtracting" : "Adding"} $${absA}$ on both sides moves the x term to the right side, with x first.`,
      line: B === 1 ? final : movedTex(s),
    });
    if (B !== 1) {
      const r = `Divide both sides by $${B}$`;
      steps.push({
        kind: "choice",
        role: "divide",
        prompt: "What do you do next to get y alone?",
        right: r,
        wrong: uniq(r, [`Divide both sides by $${-B}$`, `Multiply both sides by $${B}$`, `Subtract $${B}$ from both sides`]),
        why: `y is multiplied by $${B}$, so divide every term on both sides by $${B}$.`,
        line: final,
      });
    }
  }

  // ---------- name m and b ----------
  steps.push({
    kind: "choice",
    role: "m",
    prompt: "What is the slope, m?",
    right: num(slopeTex(p, q)),
    // (every choice written the same way, so no two look alike)
    wrong: uniq(num(slopeTex(p, q)), [
      num(slopeTex(-p, q)),
      num(b),
      num(slopeTex(q, p)),
      num(slopeTex(p + (p > 0 ? 1 : -1), q)),
      num(slopeTex(-p - 1, q)),
    ]),
    why:
      mCoef(p, q) === "" || mCoef(p, q) === "-"
        ? `$${term(p, "x")}$ means $${p}x$, so $m = ${p}$.`
        : `In $y = mx + b$, m is the number in front of x, so $m = ${m}$.`,
  });
  steps.push({
    kind: "choice",
    role: "b",
    prompt: "What is the y-intercept, b?",
    right: num(b),
    wrong: uniq(num(b), [num(-b), num(slopeTex(p, q)), num(b + 1), num(b - 1)]),
    why:
      b === 0
        ? "Nothing is added after the x term, so $b = 0$."
        : b < 0
          ? `$${final}$ is the same as $${slopeInterceptTex(p, q, 0)} + (${b})$, so $b = ${b}$.`
          : `b is the number added after the x term, so $b = ${b}$.`,
  });

  // ---------- graph it ----------
  steps.push({ kind: "tap", target: "b", prompt: PROMPTS.b });
  steps.push({ kind: "tap", target: "rise", prompt: PROMPTS.rise });
  steps.push({ kind: "tap", target: "run", prompt: PROMPTS.run });
  return steps;
}

// Where each tap goes. (null: anywhere that fits - checked by tapCheck)
export function tapTarget(prob: LineProblem, t: TapTarget): Pt | null {
  if (prob.kind === "flat") return t === "b" ? { x: 0, y: prob.k } : null;
  if (prob.kind === "vertical") return t === "cross" ? { x: prob.k, y: 0 } : null;
  const { p, q, b } = prob;
  if (t === "b") return { x: 0, y: b };
  if (t === "rise") return { x: 0, y: b + p };
  return { x: q, y: b + p };
}

// Is a tap right? If not, what to say.
export function tapCheck(prob: LineProblem, t: TapTarget, c: Pt): { ok: true } | { ok: false; note: string } {
  const at = tapTarget(prob, t);
  if (at && at.x === c.x && at.y === c.y) return { ok: true };
  if (t === "flatOther" && prob.kind === "flat") {
    if (c.y === prob.k && c.x !== 0) return { ok: true };
    return { ok: false, note: "Not quite. Stay at the same level as b." };
  }
  if (t === "verticalOther" && prob.kind === "vertical") {
    if (c.x === prob.k && c.y !== 0) return { ok: true };
    return { ok: false, note: "Not quite. Go straight up or down from the point you tapped." };
  }
  if (t === "b" && at && c.y === 0 && c.x === at.y) return { ok: false, note: "Not quite. b is on the y-axis, where x is 0." };
  if (t === "cross" && at && c.x === 0 && c.y === at.x) return { ok: false, note: "Not quite. Look on the x-axis, where y is 0." };
  if (t === "rise" && prob.kind === "slope" && c.x === prob.q && c.y === prob.b + prob.p)
    return { ok: false, note: "Not quite. First go straight up or down by the rise." };
  if (t === "run") return { ok: false, note: "Not quite. Go to the right by the run." };
  return { ok: false, note: "Not quite." };
}

export function tapHint(prob: LineProblem, t: TapTarget): string {
  const dir = (v: number) => (v > 0 ? "up" : "down");
  if (prob.kind === "flat") return t === "b" ? `$b = ${prob.k}$, so go ${dir(prob.k)} $${Math.abs(prob.k)}$ on the y-axis.` : `Any point with $y = ${prob.k}$ works.`;
  if (prob.kind === "vertical") return t === "cross" ? `The line crosses the x-axis at $x = ${prob.k}$.` : `Any point with $x = ${prob.k}$ works.`;
  const { p, q, b } = prob;
  if (t === "b") return b === 0 ? "$b = 0$, so it's where the two axes cross." : `$b = ${b}$, so go ${dir(b)} $${Math.abs(b)}$ on the y-axis.`;
  if (t === "rise") return `The slope is $${q === 1 ? `\\frac{${p}}{1}` : mValue(p, q)}$, so the rise is $${p}$: go ${dir(p)} $${Math.abs(p)}$ from b.`;
  return `The run is $${q}$: go right $${q}$.`;
}

export function whyLines(prob: LineProblem): string[] {
  if (prob.kind === "flat") return [`The slope is $0$, so the line is flat.`, `It crosses the y-axis at $b = ${prob.k}$, and every point on it has $y = ${prob.k}$.`];
  if (prob.kind === "vertical") return [`The slope is undefined, so the line goes straight up and down.`, `Every point on it has $x = ${prob.k}$.`];
  const { p, q, b } = prob;
  const asFrac = q === 1 ? `\\frac{${p}}{1}` : mValue(p, q);
  return [
    `b is $${b}$, so the line crosses the y-axis at $(0,\\ ${b})$.`,
    `The slope is $${asFrac}$: rise over run. So from b you go ${p > 0 ? "up" : "down"} $${Math.abs(p)}$ and right $${q}$, to $(${q},\\ ${b + p})$.`,
    `The line goes through both points.`,
  ];
}

// ---------- making problems ----------

// A slope p/q and a b that keep both points on the grid.
function randomSlope(): { p: number; q: number; b: number } {
  for (;;) {
    const q = pick([1, 1, 2, 3, 3, 4, 5]);
    const p = (Math.random() < 0.5 ? -1 : 1) * (q === 1 ? randInt(1, 5) : randInt(1, q + 3));
    if (gcd(p, q) !== 1) continue;
    const b = randInt(-6, 6);
    if (Math.abs(b + p) > 9) continue;
    return { p, q, b };
  }
}

export function randomSlopeIntercept(): LineProblem {
  return { kind: "slope", ...randomSlope() };
}

export function randomFlatOrVertical(): LineProblem {
  const k = (Math.random() < 0.5 ? -1 : 1) * randInt(1, 8);
  return Math.random() < 0.5 ? { kind: "flat", k } : { kind: "vertical", k };
}

// Ax + By = C whose y = mx + b has whole-number b
export function randomSolveForY(): LineProblem {
  for (;;) {
    const { p, q, b } = randomSlope();
    const k = pick([1, 1, -1]);
    const B = q * k;
    const A = (-p * B) / q;
    const C = b * B;
    if (!Number.isInteger(A) || A === 0 || Math.abs(C) > 30) continue;
    // (not 2x + 2y = 2: no number all three share)
    if (gcd(gcd(A, B), C) !== 1) continue;
    return { kind: "slope", p, q, b, start: { A, B, C } };
  }
}
