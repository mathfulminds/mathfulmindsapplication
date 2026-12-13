// Graphing Points: the problems, hints and Why? text.
//
// A problem is given four ways (docs/graphing-points-design.md):
//   list   - "Plot these points: (3, -2), (0, 4), ..."
//   table  - an x column and a y column
//   story  - "Each potion gives 75 health points..." with a table to finish
//   io     - "When the input is 2, the output is 7."
// The student plots every point; order doesn't matter.
//
// Text has math between $ signs (shown with KaTeX), the same as the other
// skills. Money is written in words ("dollars") so a $ is always math.

import { type Axis, fitAxis } from "./scale";

export type Pt = { x: number; y: number };
export type ProblemKind = "list" | "table" | "story" | "io";

export type GraphProblem = {
  kind: ProblemKind;
  prompt: string; // text with $math$
  points: Pt[]; // the answer
  xAxis: Axis;
  yAxis: Axis;
  // a story: how y is worked out from x, for hints and Why?
  story?: { xWord: (x: number) => string; yWord: string; rate: number; start: number };
  // what the table shows (table and story kinds)
  table?: { xHead: string; yHead: string; showY: boolean };
  // inputs and outputs
  io?: boolean;
};

const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: readonly T[]): T => a[rnd(a.length)];
const tex = (v: number) => String(+v.toFixed(4));
export const num = (v: number) => tex(v);
export const pairTex = (p: Pt) => `(${tex(p.x)},\\ ${tex(p.y)})`;
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

// "1, 2, 3 and 4"
function andList(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// --- plain coordinate points -------------------------------------------------

// 3 to 5 different points, in more than one quadrant, sometimes one on an
// axis. Mostly whole numbers; sometimes halves or quarters.
function coordinatePoints(differentInputs = false): Pt[] {
  const r = Math.random();
  const unit = r < 0.7 ? 1 : r < 0.88 ? 0.5 : 0.25;
  const reach = unit === 1 ? 9 : unit === 0.5 ? 9 : 9; // in steps of unit: 9, 4.5, 2.25
  const n = 3 + rnd(3);
  for (;;) {
    const pts: Pt[] = [];
    while (pts.length < n) {
      const v = () => (rnd(2 * reach + 1) - reach) * unit;
      const p = { x: v(), y: v() };
      if (pts.some((q) => same(p, q))) continue;
      // an input has only one output
      if (differentInputs && pts.some((q) => q.x === p.x)) continue;
      if (p.x === 0 && p.y === 0) continue;
      pts.push(p);
    }
    const quadrants = new Set(pts.filter((p) => p.x !== 0 && p.y !== 0).map((p) => `${p.x > 0}${p.y > 0}`));
    if (quadrants.size < Math.min(3, n - 1)) continue;
    if (unit < 1 && !pts.some((p) => !Number.isInteger(p.x) || !Number.isInteger(p.y))) continue;
    // no two points touching (they're hard to tell apart)
    if (pts.some((p, i) => pts.some((q, j) => j > i && Math.abs(p.x - q.x) <= unit && Math.abs(p.y - q.y) <= unit))) continue;
    return pts;
  }
}

// A plain coordinate plane is always the same size, ten steps each way:
// -10 to 10 by 1s, -5 to 5 by halves, -2.5 to 2.5 by quarters. The boxes
// are square and every whole number has a line.
function plainAxes(pts: Pt[]): { xAxis: Axis; yAxis: Axis } {
  const all = [...pts.map((p) => p.x), ...pts.map((p) => p.y)];
  const step = all.every(Number.isInteger) ? 1 : all.every((v) => Number.isInteger(v * 2)) ? 0.5 : 0.25;
  const a: Axis = { min: -10 * step, max: 10 * step, step, labelStep: step === 1 ? 2 : 1 };
  return { xAxis: a, yAxis: { ...a } };
}

function listProblem(): GraphProblem {
  const points = coordinatePoints();
  const ax = plainAxes(points);
  return { kind: "list", prompt: "Plot these points:", points, ...ax };
}

function tableProblem(): GraphProblem {
  const points = coordinatePoints();
  const ax = plainAxes(points);
  return { kind: "table", prompt: "Plot the points from the table:", points, ...ax, table: { xHead: "x", yHead: "y", showY: true } };
}

function ioProblem(): GraphProblem {
  const points = coordinatePoints(true);
  const ax = plainAxes(points);
  const lines = points.map((p) => `When the input is $${tex(p.x)}$, the output is $${tex(p.y)}$.`);
  return {
    kind: "io",
    prompt: `Plot each input and output as a point (input, output):\n${lines.join("\n")}`,
    points,
    ...ax,
    io: true,
  };
}

// --- stories -----------------------------------------------------------------

type Template = {
  xTitle: string;
  yTitle: string;
  rates: number[];
  starts: number[]; // 0 = no starting amount
  text: (rate: string, start: string, xs: string) => string;
  xWord: (x: number) => string; // "3 potions"
  yWord: string; // "health points"
};

const plural = (one: string, many: string) => (x: number) => `$${tex(x)}$ ${x === 1 ? one : many}`;

const TEMPLATES: Template[] = [
  {
    xTitle: "potions", yTitle: "health points", rates: [25, 50, 75, 100], starts: [0],
    text: (r, _s, xs) => `Each potion gives ${r} health points. Plot the health points for ${xs} potions.`,
    xWord: plural("potion", "potions"), yWord: "health points",
  },
  {
    xTitle: "tickets", yTitle: "cost (dollars)", rates: [5, 6, 8, 10, 12, 15], starts: [0],
    text: (r, _s, xs) => `Movie tickets cost ${r} dollars each. Plot the cost of ${xs} tickets.`,
    xWord: plural("ticket", "tickets"), yWord: "dollars",
  },
  {
    xTitle: "weeks", yTitle: "savings (dollars)", rates: [5, 10, 20, 25], starts: [10, 20, 50],
    text: (r, s, xs) => `A class has ${s} dollars saved and adds ${r} dollars each week. Plot the savings after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "dollars",
  },
  {
    xTitle: "days", yTitle: "pages read", rates: [10, 15, 20, 25, 30], starts: [0],
    text: (r, _s, xs) => `A student reads ${r} pages each day. Plot the pages read after ${xs} days.`,
    xWord: plural("day", "days"), yWord: "pages",
  },
  {
    xTitle: "hours", yTitle: "miles", rates: [40, 50, 60, 75], starts: [0],
    text: (r, _s, xs) => `A train travels ${r} miles each hour. Plot the miles traveled after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "miles",
  },
  {
    xTitle: "batches", yTitle: "cups of sugar", rates: [0.5, 0.25, 1.5], starts: [0],
    text: (r, _s, xs) => `Each batch of cookies uses ${r} cups of sugar. Plot the cups of sugar for ${xs} batches.`,
    xWord: plural("batch", "batches"), yWord: "cups",
  },
  {
    xTitle: "weeks", yTitle: "height (inches)", rates: [1, 2, 3], starts: [2, 4, 5],
    text: (r, s, xs) => `A plant is ${s} inches tall and grows ${r} inches each week. Plot its height after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "inches",
  },
];

function storyProblem(): GraphProblem {
  for (;;) {
    const t = pick(TEMPLATES);
    const rate = pick(t.rates);
    const start = pick(t.starts);
    const n = 3 + rnd(3);
    const first = start > 0 ? 0 : 1;
    const xs = Array.from({ length: n }, (_, i) => first + i);
    const points = xs.map((x) => ({ x, y: +(start + rate * x).toFixed(6) }));
    const xAxis = fitAxis(xs, { firstQuadrant: true, title: t.xTitle });
    const yAxis = fitAxis(points.map((p) => p.y), { firstQuadrant: true, title: t.yTitle });
    if (!xAxis || !yAxis) continue;
    if ((yAxis.max - yAxis.min) / yAxis.step > 16) continue; // keep it readable
    const m = (v: number) => `$${tex(v)}$`;
    return {
      kind: "story",
      prompt: t.text(m(rate), m(start), andList(xs.map((x) => m(x)))),
      points,
      xAxis,
      yAxis,
      story: { xWord: t.xWord, yWord: t.yWord, rate, start },
      table: { xHead: t.xTitle, yHead: t.yTitle, showY: false },
    };
  }
}

// --- one problem -------------------------------------------------------------

const MAKERS: Record<ProblemKind, () => GraphProblem> = { list: listProblem, table: tableProblem, story: storyProblem, io: ioProblem };
export const KINDS: ProblemKind[] = ["list", "table", "story", "io"];

// A problem of one kind (the examples on "Solve your own problem").
export function makeGraphingProblem(kind: ProblemKind): GraphProblem {
  return MAKERS[kind]();
}

// A new problem, a different kind from the last one.
export function generateGraphingProblem(last?: ProblemKind): GraphProblem {
  const kinds = KINDS.filter((k) => k !== last);
  return MAKERS[pick(kinds)]();
}

// --- hints and Why? ----------------------------------------------------------

const lines = (v: number, step: number) => {
  if (step === 1) return "";
  const n = Math.abs(v) / step;
  return ` ($${tex(n)}$ ${n === 1 ? "line" : "lines"} of $${tex(step)}$)`;
};

// how a story's y is worked out: "$3$ potions give $3 \cdot 75 = 225$ health points"
function storyWork(p: GraphProblem, pt: Pt) {
  const s = p.story!;
  const product = `${tex(pt.x)} \\cdot ${tex(s.rate)}`;
  const sum = s.start ? `${tex(s.start)} + ${product}` : product;
  return `${s.xWord(pt.x)}: $${sum} = ${tex(pt.y)}$ ${s.yWord}`;
}

// The hint (Leo's three steps) for one point that isn't right yet, with its
// own numbers. A story first works out the point.
export function hintSteps(p: GraphProblem, pt: Pt): string[] {
  const move = (letter: string, v: number, step: number, pos: string, neg: string, still: string) =>
    v === 0
      ? `$${letter}$ is $0$, so don't move ${still}.`
      : `$${letter}$ is $${tex(v)}$, which is ${v > 0 ? "positive" : "negative"}, so move ${v > 0 ? pos : neg} $${tex(Math.abs(v))}$${lines(v, step)}.`;
  const steps = [
    "Start at the origin, $(0,\\ 0)$.",
    move("x", pt.x, p.xAxis.step, "right", "left", "left or right"),
    move("y", pt.y, p.yAxis.step, "up", "down", "up or down"),
  ];
  if (p.story) steps.unshift(`Find the point. ${cap(storyWork(p, pt))}, so the point is $${pairTex(pt)}$.`);
  return steps;
}

const cap = (t: string) => (t.startsWith("$") ? t : t[0].toUpperCase() + t.slice(1));

// Why? for one point: a reason, not a command.
export function whyPoint(p: GraphProblem, pt: Pt): string {
  const where = (letter: string, v: number, step: number, pos: string, neg: string, axis: string) =>
    v === 0
      ? `$${letter}$ is $0$, so it's on the $${axis}$-axis.`
      : `$${letter}$ is $${tex(v)}$, so it's $${tex(Math.abs(v))}$ ${v > 0 ? pos : neg}${lines(v, step)}.`;
  const parts = [
    where("x", pt.x, p.xAxis.step, "to the right of the origin", "to the left of the origin", "y"),
    where("y", pt.y, p.yAxis.step, "up", "down", "x"),
  ];
  if (p.story) parts.unshift(`${cap(storyWork(p, pt))}.`);
  return parts.join(" ");
}

// Said once, above the points' Why? lines.
export function whyIntro(p: GraphProblem): string | null {
  return p.io ? "Each point is (input, output), so the input is $x$ and the output is $y$." : null;
}

// Which answers are still missing, given the student's right points.
export function missing(p: GraphProblem, right: Pt[]): Pt[] {
  const left = [...p.points];
  right.forEach((r) => {
    const k = left.findIndex((a) => same(a, r));
    if (k >= 0) left.splice(k, 1);
  });
  return left;
}
export { same as samePoint };
