// Slope with the formula: from two points, a table, or a word problem.
// (Slope from a graph is drawn on the grid instead - components/slope.)
//
//   (2, 5) and (6, -3)          each number labeled x1, y1, x2, y2 above it
//   m = (y2 - y1)/(x2 - x1)     the formula
//   m = (-3 - 5)/(6 - 2)        the numbers put in: top, then bottom
//   m = -8/4                    worked out on a new line: top, then bottom
//   m = -2                      simplified
//
// (x1, y1) is the first point given. A negative number being subtracted
// keeps its parentheses: 5 - (-3). The slope is a simplified fraction with
// the sign in front, never a mixed number; a whole number stays whole.

import type { SolverInstance, SolverStep, GridRow } from "./types";
import { BLANK, randInt, shuffle } from "./isolateVariableCore";
import { dedup, choicesWith } from "./oneStepRational";
import { makeFraction, fractionToKatex } from "./fraction";

export type Pt = { x: number; y: number };

export type SlopeStory = {
  text: string; // the story, with its two points in it
  question: string; // "How fast is the candle's height changing?"
  xOne: string; // "hour"
  xMany: string; // "hours"
  yOne: string; // "inch"
  yMany: string; // "inches"
};

export type SlopeProblem =
  | { kind: "points"; p1: Pt; p2: Pt }
  | { kind: "table"; rows: Pt[]; xLetter?: string; yLetter?: string }
  | { kind: "story"; p1: Pt; p2: Pt; story: SlopeStory };

// ---------- writing numbers ----------

const n = (v: number) => `${v}`;
// a - b, with a negative b in parentheses
const minus = (a: number, b: number) => `${n(a)} - ${b < 0 ? `(${n(b)})` : n(b)}`;
const plus = (a: number, b: number) => `${n(a)} + ${b < 0 ? `(${n(b)})` : n(b)}`;
const frac = (top: string, bottom: string) => `\\dfrac{${top}}{${bottom}}`;
const pairTex = (p: Pt) => `(${n(p.x)},\\ ${n(p.y)})`;
// (a little room under each label lifts it off the number)
const label = (v: string) => `${v}\\rule[-0.3em]{0pt}{0.3em}`;
// The y's are blue and the x's red, in the points and the formula, from the
// moment they're put into the formula: the top, then the bottom.
type Colors = { y?: boolean; x?: boolean };
const Y_BLUE = "#2e6fa3"; // var(--blue)
const X_RED = "#e2574c"; // var(--coral)
const paint = (on: boolean | undefined, color: string, tex: string) => (on ? `\\textcolor{${color}}{${tex}}` : tex);
const yPaint = (c: Colors, tex: string) => paint(c.y, Y_BLUE, tex);
const xPaint = (c: Colors, tex: string) => paint(c.x, X_RED, tex);
const labeled = (p: Pt, i: 1 | 2, c: Colors = {}) =>
  `(${xPaint(c, `\\overset{${label(`x_${i}`)}}{${n(p.x)}}`)},\\ ${yPaint(c, `\\overset{${label(`y_${i}`)}}{${n(p.y)}}`)})`;
// room kept for a number still to come, so nothing moves when it arrives
const room = (tex: string) => `\\phantom{${tex}}`;

// The slope, written the way the answer is: -2, 3/4, -3/4, undefined.
export function slopeTex(dy: number, dx: number): string {
  if (dx === 0) return "\\text{undefined}";
  return fractionToKatex(makeFraction(dy, dx));
}

// Why a subtraction comes out the way it does.
function subtractWhy(a: number, b: number): string {
  const r = a - b;
  if (b < 0) return `Subtracting $${b}$ is the same as adding $${-b}$, so $${minus(a, b)} = ${r}$.`;
  return `$${minus(a, b)} = ${r}$.`;
}

// ---------- the steps ----------

function row(left: string, right: string, highlight?: GridRow["highlight"]): GridRow {
  return { cells: [left, BLANK, "=", right], ...(highlight ? { highlight } : {}) };
}

export function buildSlopeInstance(prob: SlopeProblem): SolverInstance {
  const p1 = prob.kind === "table" ? prob.rows[0] : prob.p1;
  const p2 = prob.kind === "table" ? prob.rows[1] : prob.p2;
  const dy = p2.y - p1.y;
  const dx = p2.x - p1.x;
  const steps: SolverStep[] = [];
  const pointsRowIn = (c: Colors = {}): GridRow => ({ cells: [labeled(p1, 1, c), BLANK, "\\text{and}", labeled(p2, 2, c)], marginBottom: 8 });
  const pointsRow = pointsRowIn();
  // (two points are the problem's first line; a table or a story writes them below)
  const pointsSlot = prob.kind === "points" ? "__initial__" : "points";
  const formulaIn = (c: Colors = {}) => row("m", frac(yPaint(c, "y_2 - y_1"), xPaint(c, "x_2 - x_1")));

  // ---------- the problem ----------
  let initialRow: GridRow;
  let problemText: string;
  if (prob.kind === "points") {
    problemText = `Find the slope of the line through $${pairTex(p1)}$ and $${pairTex(p2)}$.`;
    initialRow = pointsRow;
  } else if (prob.kind === "table") {
    const xl = prob.xLetter ?? "x";
    const yl = prob.yLetter ?? "y";
    problemText = "Find the slope of the line from the table.";
    const body = prob.rows.map((r) => `${n(r.x)} & ${n(r.y)}`).join(" \\\\ ");
    initialRow = { cells: [`\\begin{array}{|c|c|}\\hline ${xl} & ${yl} \\\\ \\hline ${body} \\\\ \\hline\\end{array}`, BLANK, "", BLANK], firstCellSpans: 4, marginBottom: 8 };
    // the first two rows are the two points
    const swapped = `$${pairTex({ x: p1.y, y: p1.x })}$ and $${pairTex({ x: p2.y, y: p2.x })}$`;
    const across = `$${pairTex({ x: p1.x, y: p2.x })}$ and $${pairTex({ x: p1.y, y: p2.y })}$`;
    const right = `$${pairTex(p1)}$ and $${pairTex(p2)}$`;
    steps.push({
      stepId: "points_from_table",
      rowUpdates: [{ slotId: "points", row: pointsRow }],
      prompt: "Each row of the table is a point. Which two points are the first two rows?",
      choices: choicesWith(right, dedup(right, [
        { text: swapped, tag: "swapped_x_and_y" },
        { text: across, tag: "read_down_a_column" },
        { text: `$${pairTex({ x: p1.x, y: p2.y })}$ and $${pairTex({ x: p2.x, y: p1.y })}$`, tag: "mixed_up_the_points" },
        { text: `$${pairTex(p2)}$ and $${pairTex(prob.rows[2])}$`, tag: "wrong_rows" },
      ], 2)),
      explanationOnCorrect: `Each row is a point $(x,\\ y)$: the first row is $${pairTex(p1)}$ and the second is $${pairTex(p2)}$.`,
    });
  } else {
    const s = prob.story;
    problemText = `${s.text} ${s.question}`;
    initialRow = { cells: [`x = \\text{${s.xMany}},\\quad y = \\text{${s.yMany}}`, BLANK, "", BLANK], firstCellSpans: 4, marginBottom: 8 };
    const right = `$${pairTex(p1)}$ and $${pairTex(p2)}$`;
    steps.push({
      stepId: "points_from_story",
      rowUpdates: [{ slotId: "points", row: pointsRow }],
      prompt: `Each point is (${s.xMany}, ${s.yMany}). Which two points does the story give?`,
      choices: choicesWith(right, dedup(right, [
        { text: `$${pairTex({ x: p1.y, y: p1.x })}$ and $${pairTex({ x: p2.y, y: p2.x })}$`, tag: "swapped_x_and_y" },
        { text: `$${pairTex({ x: p1.x, y: p2.x })}$ and $${pairTex({ x: p1.y, y: p2.y })}$`, tag: "mixed_up_the_points" },
        { text: `$${pairTex({ x: p1.x, y: p2.y })}$ and $${pairTex({ x: p2.x, y: p1.y })}$`, tag: "mixed_up_the_points" },
      ], 2)),
      explanationOnCorrect: `The ${s.xMany} are $x$ and the ${s.yMany} are $y$, so the points are $${pairTex(p1)}$ and $${pairTex(p2)}$.`,
    });
  }

  // ---------- 1. the formula ----------
  steps.push({
    stepId: "formula",
    rowUpdates: [{ slotId: "formula", row: formulaIn() }],
    prompt: "Which formula finds the slope?",
    choices: shuffle([
      { text: `$m = ${frac("y_2 - y_1", "x_2 - x_1")}$`, isCorrect: true, misconceptionTag: null },
      { text: `$m = ${frac("x_2 - x_1", "y_2 - y_1")}$`, isCorrect: false, misconceptionTag: "run_over_rise" },
      { text: `$m = ${frac("y_2 - x_2", "y_1 - x_1")}$`, isCorrect: false, misconceptionTag: "mixes_x_and_y" },
    ]),
    explanationOnCorrect: "Slope is rise over run: the change in $y$ over the change in $x$.",
  });

  // ---------- 2. the numbers put in: the top, then the bottom ----------
  const top = minus(p2.y, p1.y);
  const bottom = minus(p2.x, p1.x);
  const parens = (a: number) => (a < 0 ? " A negative number being subtracted keeps its parentheses." : "");
  const putChoices = (right: string, wrong: { text: string; tag: string }[]) =>
    choicesWith(`$${right}$`, dedup(`$${right}$`, wrong.map((w) => ({ ...w, text: `$${w.text}$` })), 2));
  steps.push({
    stepId: "top_numbers",
    rowUpdatesOnShow: [
      { slotId: pointsSlot, row: pointsRowIn({ y: true }) },
      { slotId: "formula", row: formulaIn({ y: true }) },
    ],
    rowUpdates: [{ slotId: "work", row: row("m", frac(yPaint({ y: true }, top), room(bottom))) }],
    prompt: "Place the numbers on the top of the fraction. Which option is correct?",
    choices: putChoices(top, [
      { text: minus(p1.y, p2.y), tag: "subtracts_backward" },
      { text: minus(p2.x, p1.x), tag: "used_x_on_top" },
      { text: minus(p2.y, p2.x), tag: "mixes_x_and_y" },
      { text: minus(p1.y, p1.x), tag: "mixes_x_and_y" },
      { text: plus(p2.y, p1.y), tag: "added_instead_of_subtracted" },
      { text: minus(p2.y, p1.x), tag: "mixes_x_and_y" },
    ]),
    explanationOnCorrect: `$y_2 = ${p2.y}$ and $y_1 = ${p1.y}$, so the top is $${top}$.` + parens(p1.y),
  });
  steps.push({
    stepId: "bottom_numbers",
    rowUpdatesOnShow: [
      { slotId: pointsSlot, row: pointsRowIn({ y: true, x: true }) },
      { slotId: "formula", row: formulaIn({ y: true, x: true }) },
    ],
    rowUpdates: [{ slotId: "work", row: row("m", frac(yPaint({ y: true }, top), xPaint({ x: true }, bottom))) }],
    prompt: "Place the numbers on the bottom of the fraction. Which option is correct?",
    choices: putChoices(bottom, [
      { text: minus(p1.x, p2.x), tag: "subtracts_backward" },
      { text: minus(p2.y, p1.y), tag: "used_y_on_bottom" },
      { text: minus(p2.x, p2.y), tag: "mixes_x_and_y" },
      { text: minus(p1.x, p1.y), tag: "mixes_x_and_y" },
      { text: plus(p2.x, p1.x), tag: "added_instead_of_subtracted" },
      { text: minus(p2.x, p1.y), tag: "mixes_x_and_y" },
    ]),
    explanationOnCorrect: `$x_2 = ${p2.x}$ and $x_1 = ${p1.x}$, so the bottom is $${bottom}$.` + parens(p1.x),
  });

  // ---------- 3. the top, then the bottom, worked out on a new line ----------
  const diffChoices = (a: number, b: number) => {
    const r = a - b;
    return choicesWith(`$${r}$`, dedup(`$${r}$`, [
      { text: `$${a + b}$`, tag: "added_instead_of_subtracted" },
      { text: `$${-r}$`, tag: "subtracted_backward" },
      { text: `$${r + (r >= 0 ? 2 : -2)}$`, tag: "arithmetic_slip" },
      { text: `$${r - 1}$`, tag: "arithmetic_slip" },
    ], 2));
  };
  steps.push({
    stepId: "top",
    rowUpdates: [{ slotId: "result", row: row("m", frac(yPaint({ y: true }, n(dy)), room(n(dx)))) }],
    prompt: `What is $${top}$?`,
    choices: diffChoices(p2.y, p1.y),
    explanationOnCorrect: subtractWhy(p2.y, p1.y),
  });
  steps.push({
    stepId: "bottom",
    rowUpdates: [{ slotId: "result", row: row("m", frac(yPaint({ y: true }, n(dy)), xPaint({ x: true }, n(dx)))) }],
    prompt: `What is $${bottom}$?`,
    choices: diffChoices(p2.x, p1.x),
    explanationOnCorrect: subtractWhy(p2.x, p1.x),
  });

  // ---------- 4. the slope ----------
  const answer = slopeTex(dy, dx);
  const story = prob.kind === "story" ? prob.story : null;
  // "inches per hour" ("inch per hour" for 1 or -1)
  const unitsOf = (one: boolean) => (story ? ` ${one ? story.yOne : story.yMany} per ${story.xOne}` : "");
  const withUnits = (tex: string, value: number | null) => `$${tex}$${unitsOf(value !== null && Math.abs(value) === 1)}`;
  const value = dx === 0 ? null : dy / dx;
  const finalCell = story && dx !== 0 ? `${answer}\\ \\text{${unitsOf(Math.abs(value!) === 1).trim()}}` : answer;
  let finalChoices;
  let why: string;
  if (dx === 0) {
    finalChoices = choicesWith("undefined", [
      { text: "$0$", tag: "zero_and_undefined_mixed_up" },
      { text: `$${dy}$`, tag: "ignored_the_bottom" },
    ]);
    why = `You can't divide by 0, so the slope is undefined. The line goes straight up and down.`;
  } else if (dy === 0) {
    finalChoices = choicesWith(withUnits("0", 0), [
      { text: "undefined", tag: "zero_and_undefined_mixed_up" },
      { text: withUnits(n(dx), dx), tag: "ignored_the_top" },
    ]);
    why = `0 divided by any number is 0, so the slope is 0. The line is flat.` + (story ? ` The ${story.yMany} don't change.` : "");
  } else {
    const correct = withUnits(answer, value);
    const flippedUnits = story ? `$${answer}$ ${Math.abs(value!) === 1 ? story.xOne : story.xMany} per ${story.yOne}` : null;
    finalChoices = choicesWith(correct, dedup(correct, [
      ...(flippedUnits ? [{ text: flippedUnits, tag: "flipped_the_units" }] : []),
      { text: withUnits(slopeTex(dx, dy), dx / dy), tag: "run_over_rise" },
      { text: withUnits(slopeTex(-dy, dx), -value!), tag: "wrong_sign" },
      { text: withUnits(slopeTex(dy + (dy > 0 ? 1 : -1), dx), null), tag: "arithmetic_slip" },
    ], 2));
    const f = makeFraction(dy, dx);
    const simplified = f.num !== dy || f.den !== dx;
    why = simplified
      ? `$${frac(n(dy), n(dx))} = ${answer}$` + (dx < 0 && f.den !== 1 ? ", with the negative sign in front." : ".")
      : `$${answer}$ can't be simplified.`;
    if (story) why += ` The ${story.yMany} change by $${answer}$ for every ${story.xOne}.`;
  }
  if (prob.kind === "table") why += " Any two rows of the table give the same slope.";
  steps.push({
    stepId: "slope",
    rowUpdates: [{ slotId: "answer", row: row("m", finalCell, "success") }],
    prompt: dx === 0 ? `What is $${frac(n(dy), "0")}$?` : story ? "What is the slope, with its units?" : `What is $${frac(n(dy), n(dx))}$ simplified?`,
    choices: finalChoices,
    explanationOnCorrect: why,
  });

  return { initialRow, steps, eqColumnIndex: 2, termAlign: "right", problemText, fixedNumberForm: true };
}

// ---------- making problems ----------

const pick = <T,>(xs: readonly T[]): T => xs[randInt(0, xs.length - 1)];

// Two points, sometimes on a flat line (slope 0) or a vertical one (undefined).
export function randomPoints(): { p1: Pt; p2: Pt } {
  const r = Math.random();
  const v = () => randInt(-9, 9);
  for (;;) {
    const p1 = { x: v(), y: v() };
    const p2 = { x: v(), y: v() };
    if (r < 0.1) p2.y = p1.y;
    else if (r < 0.2) p2.x = p1.x;
    else if (p1.x === p2.x || p1.y === p2.y) continue;
    if (p1.x === p2.x && p1.y === p2.y) continue;
    return { p1, p2 };
  }
}

// 3 or 4 rows on one line; sometimes flat.
export function randomTable(): Pt[] {
  for (;;) {
    const run = randInt(1, 3);
    const rise = Math.random() < 0.1 ? 0 : randInt(-6, 6);
    if (rise === 0 && Math.random() < 0.9) continue; // flat only now and then
    const count = randInt(3, 4);
    const x0 = randInt(-4, 3);
    const y0 = randInt(-9, 9);
    const rows = Array.from({ length: count }, (_, i) => ({ x: x0 + i * run, y: y0 + i * rise }));
    if (rows.some((r) => Math.abs(r.y) > 15)) continue;
    return rows;
  }
}

type StoryTemplate = {
  make: (a: Pt, b: Pt) => { text: string; question: string };
  xOne: string; xMany: string; yOne: string; yMany: string;
  rates: number[]; // per one x
  x: [number, number]; // where x can start
  y: [number, number]; // where y can start
};

const STORIES: StoryTemplate[] = [
  {
    make: (a, b) => ({ text: `A candle is ${a.y} inches tall after ${a.x} hours. After ${b.x} hours, it is ${b.y} inches tall.`, question: "How fast is the candle's height changing?" }),
    xOne: "hour", xMany: "hours", yOne: "inch", yMany: "inches", rates: [-1, -2, -3], x: [1, 3], y: [12, 20],
  },
  {
    make: (a, b) => ({ text: `Maya has ${a.y} dollars saved after ${a.x} weeks and ${b.y} dollars saved after ${b.x} weeks.`, question: "How fast are her savings changing?" }),
    xOne: "week", xMany: "weeks", yOne: "dollar", yMany: "dollars", rates: [5, 10, 15, 20, 0], x: [1, 4], y: [20, 60],
  },
  {
    make: (a, b) => ({ text: `A plant is ${a.y} centimeters tall on day ${a.x} and ${b.y} centimeters tall on day ${b.x}.`, question: "How fast is the plant growing?" }),
    xOne: "day", xMany: "days", yOne: "centimeter", yMany: "centimeters", rates: [1, 2, 3], x: [2, 6], y: [3, 12],
  },
  {
    make: (a, b) => ({ text: `A tank has ${a.y} gallons of water after ${a.x} minutes and ${b.y} gallons after ${b.x} minutes.`, question: "How fast is the amount of water changing?" }),
    xOne: "minute", xMany: "minutes", yOne: "gallon", yMany: "gallons", rates: [-3, -4, -5, -6, 0], x: [1, 4], y: [60, 90],
  },
  {
    make: (a, b) => ({ text: `A phone's battery is at ${a.y} percent after ${a.x} hours of use and ${b.y} percent after ${b.x} hours.`, question: "How fast is the battery changing?" }),
    xOne: "hour", xMany: "hours", yOne: "percent", yMany: "percent", rates: [-5, -10, -15], x: [1, 2], y: [70, 95],
  },
  {
    make: (a, b) => ({ text: `After ${a.x} hours, a car has gone ${a.y} miles. After ${b.x} hours, it has gone ${b.y} miles.`, question: "How fast is the car going?" }),
    xOne: "hour", xMany: "hours", yOne: "mile", yMany: "miles", rates: [40, 45, 50, 55, 60, 65], x: [1, 3], y: [0, 0],
  },
  {
    make: (a, b) => ({ text: `The temperature is ${a.y} degrees ${a.x} hours after sunset and ${b.y} degrees ${b.x} hours after sunset.`, question: "How fast is the temperature changing?" }),
    xOne: "hour", xMany: "hours", yOne: "degree", yMany: "degrees", rates: [-2, -3, -4, 0], x: [1, 3], y: [60, 80],
  },
  {
    make: (a, b) => ({ text: `A hiker is at ${a.y} feet after ${a.x} minutes of climbing and ${b.y} feet after ${b.x} minutes.`, question: "How fast is the hiker climbing?" }),
    xOne: "minute", xMany: "minutes", yOne: "foot", yMany: "feet", rates: [10, 15, 20, 25], x: [5, 10], y: [500, 900],
  },
];

export function randomStory(): { p1: Pt; p2: Pt; story: SlopeStory } {
  const t = pick(STORIES);
  const rate = pick(t.rates);
  const x1 = randInt(t.x[0], t.x[1]);
  const x2 = x1 + randInt(2, 4);
  // a car starts from where it has gone some miles already
  const start = t.y[0] === 0 ? rate * x1 : randInt(t.y[0], t.y[1]);
  const p1 = { x: x1, y: start };
  const p2 = { x: x2, y: start + rate * (x2 - x1) };
  const { text, question } = t.make(p1, p2);
  return { p1, p2, story: { text, question, xOne: t.xOne, xMany: t.xMany, yOne: t.yOne, yMany: t.yMany } };
}

export function generateSlopePointsInstance(): SolverInstance {
  return buildSlopeInstance({ kind: "points", ...randomPoints() });
}
export function generateSlopeTableInstance(): SolverInstance {
  return buildSlopeInstance({ kind: "table", rows: randomTable() });
}
export function generateSlopeStoryInstance(): SolverInstance {
  return buildSlopeInstance({ kind: "story", ...randomStory() });
}
export function generateSlopeFormulaInstance(): SolverInstance {
  const r = Math.random();
  return r < 0.4 ? generateSlopePointsInstance() : r < 0.7 ? generateSlopeTableInstance() : generateSlopeStoryInstance();
}
