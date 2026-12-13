// Slope from a graph: a line through two marked points on a -10 to 10 grid.
// The student starts at the point on the left (the lower one when the line
// is straight up and down), taps the corner straight up or down from it,
// level with the other point (the rise), then taps the other point (the
// run). Then: the rise, the run, and the slope (see docs/slope-design.md).

import type { Axis } from "@/lib/graph/scale";
import { slopeTex } from "@/lib/skills/slope";

export type Pt = { x: number; y: number };
export type SlopeGraphProblem = {
  a: Pt; // where the student starts
  b: Pt;
  axis: Axis;
};

const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export const GRID: Axis = { min: -10, max: 10, step: 1, labelStep: 1 };

// Starts at the left point; a straight up-and-down line starts at the lower.
export function slopeGraph(p: Pt, q: Pt): SlopeGraphProblem {
  const first = p.x < q.x || (p.x === q.x && p.y < q.y);
  return { a: first ? p : q, b: first ? q : p, axis: GRID };
}

// Mostly lines that go up or down; now and then a flat or vertical one.
export function randomSlopeGraph(): SlopeGraphProblem {
  const r = Math.random();
  for (;;) {
    const run = r < 0.1 ? 0 : randInt(1, 6);
    const rise = r >= 0.1 && r < 0.2 ? 0 : (Math.random() < 0.5 ? -1 : 1) * randInt(1, 8);
    if (run === 0 && rise === 0) continue;
    const a = { x: randInt(-8, 8 - run), y: randInt(-8, 8) };
    const b = { x: a.x + run, y: a.y + rise };
    if (Math.abs(b.y) > 8) continue;
    return slopeGraph(a, b);
  }
}

export const riseOf = (p: SlopeGraphProblem) => p.b.y - p.a.y;
export const runOf = (p: SlopeGraphProblem) => p.b.x - p.a.x;
// the corner straight up or down from the start, level with the other point
export const cornerOf = (p: SlopeGraphProblem): Pt => ({ x: p.a.x, y: p.b.y });

export const pairTex = (q: Pt) => `(${q.x},\\ ${q.y})`;
const boxes = (k: number) => `$${k}$ ${k === 1 ? "box" : "boxes"}`;

// ---------- words ----------

export const PROMPTS = {
  start: "Click or tap the point on the left to start.",
  startVertical: "Click or tap the lower point to start.",
  rise: "Move up or down until you are at the same level as the other point.",
  run: "Now click or tap the other point.",
};

export function riseHint(p: SlopeGraphProblem): string {
  const rise = riseOf(p);
  if (rise === 0) return "";
  return `From $${pairTex(p.a)}$, count ${rise > 0 ? "up" : "down"} until you're level with $${pairTex(p.b)}$: ${boxes(Math.abs(rise))}.`;
}

export function whyLines(p: SlopeGraphProblem): string[] {
  const rise = riseOf(p);
  const run = runOf(p);
  const out = [
    run === 0
      ? `Start at the lower point, $${pairTex(p.a)}$.`
      : `Start at the point on the left, $${pairTex(p.a)}$, so the run goes right.`,
    rise === 0
      ? `The two points are level, so you don't go up or down: the rise is $0$.`
      : `You go ${rise > 0 ? "up" : "down"} ${boxes(Math.abs(rise))} to be level with $${pairTex(p.b)}$, so the rise is $${rise}$.`,
    run === 0
      ? `The other point is straight above, so you don't go right: the run is $0$.`
      : `Then you go right ${boxes(run)} to reach it, so the run is $${run}$.`,
  ];
  if (run === 0) out.push(`Rise over run is $\\frac{${rise}}{0}$. You can't divide by 0, so the slope is undefined.`);
  else if (rise === 0) out.push(`Rise over run is $\\frac{0}{${run}} = 0$, so the slope is $0$. The line is flat.`);
  else {
    const s = slopeTex(rise, run);
    const same = s === `\\dfrac{${rise}}{${run}}` || (run === 1 && s === `${rise}`);
    out.push(`Rise over run is $\\frac{${rise}}{${run}}${same ? "" : ` = ${s}`}$, so the slope is $${s}$.`);
  }
  return out;
}

// The three questions after the triangle is drawn: the right answer first.
export type Question = { prompt: string; right: string; wrong: string[] };
export function questions(p: SlopeGraphProblem): Question[] {
  const rise = riseOf(p);
  const run = runOf(p);
  const uniq = (right: string, xs: string[]) => [...new Set(xs.filter((x) => x !== right))].slice(0, 2);
  const num = (v: number) => `$${v}$`;
  const slope = run === 0 ? "undefined" : `$${slopeTex(rise, run)}$`;
  return [
    { prompt: "What is the rise?", right: num(rise), wrong: uniq(num(rise), [num(-rise), num(run), num(rise + 1), num(rise - 1)]) },
    { prompt: "What is the run?", right: num(run), wrong: uniq(num(run), [num(-run), num(rise), num(run + 1), num(run + 2)]) },
    {
      prompt: "What is the slope?",
      right: slope,
      wrong: uniq(slope, [
        run === 0 ? "$0$" : rise === 0 ? "undefined" : `$${slopeTex(-rise, run)}$`,
        rise === 0 ? `$${run}$` : `$${slopeTex(run, rise)}$`,
        "$0$",
        "undefined",
        num(rise),
        num(-rise),
      ]),
    },
  ];
}
