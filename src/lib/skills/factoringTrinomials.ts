// Trinomials with a common factor to take out first, in two forms:
//
//   Factoring only (an expression, nothing to solve):
//     4x³ + 14x² + 6x  ->  2x(2x² + 7x + 3)  ->  2x(2x + 1)(x + 3)
//   An equation whose terms all have an x:
//     4x³ + 14x² + 6x = 0  ->  2x(2x² + 7x + 3) = 0
//       ->  2x = 0 or 2x² + 7x + 3 = 0  ->  x = 0, and the two answers of
//           the quadratic
//
// The common factor is a number, a power of x (up to x^98, so the highest
// power in the problem is 100), or both. It is asked for in two questions -
// the number, then the power of x - and then each term is divided by it.
// What's left in the parentheses is ax² + bx + c, factored by the builders
// for x² + bx + c (quadraticsFactoring), slip and slide (quadraticsSlipSlide)
// or the Australian method (quadraticsAustralian).

import type { SolverInstance, SolverStep, GridRow } from "./types";
import { BLANK } from "./isolateVariableCore";
import type { ComparisonSymbol } from "./inequalityCore";
import { REL, JOIN, withCorrect, dedup } from "./compoundInequalities";
import { buildFactorInstance, factorNumbers, exprLine } from "./quadraticsFactoring";
import { buildSlipInstance, slipNumbers, generateSlipProblem } from "./quadraticsSlipSlide";
import { buildAustralianInstance } from "./quadraticsAustralian";
import type { LeadingMethod, Prelude, QuadInput } from "./quadraticsSetup";
import { buildQuadraticInstance, generateLeadingProblem } from "./quadraticsSetup";

// a·x^(k+2) + b·x^(k+1) + c·x^k   (k = 0: plain ax² + bx + c)
export interface Trinomial {
  a: number;
  b: number;
  c: number;
  k?: number;
}

export const MAX_POWER = 100;
const EQ = "=" as unknown as ComparisonSymbol;
const $ = (t: string) => `$${t}$`;
const gcd = (m: number, n: number): number => {
  m = Math.abs(m);
  n = Math.abs(n);
  while (n) [m, n] = [n, m % n];
  return m;
};
// x to a power: "", "x", "x^2", "x^{15}"
const pow = (x: string, p: number) => (p === 0 ? "" : p === 1 ? x : p < 10 ? `${x}^${p}` : `${x}^{${p}}`);
// a term without its sign, a coefficient of 1 left off: "x^2", "3x", "6"
const mono = (coef: number, p: number, x: string) => {
  const a = Math.abs(coef);
  return p === 0 ? `${a}` : `${a === 1 ? "" : a}${pow(x, p)}`;
};
// a term with its sign when negative: "-3x", "6"
const term = (coef: number, p: number, x: string) => `${coef < 0 ? "-" : ""}${mono(coef, p, x)}`;
// three terms written out: "4x^3 + 14x^2 + 6x"
const polyTex = (t: Trinomial, x: string) => {
  const k = t.k ?? 0;
  return `${term(t.a, k + 2, x)} ${t.b < 0 ? "-" : "+"} ${mono(t.b, k + 1, x)} ${t.c < 0 ? "-" : "+"} ${mono(t.c, k, x)}`;
};
// ...with the terms not found yet still taking up their room (unseen), so
// nothing moves as each one appears
const partialTex = (t: Trinomial, shown: number, x: string) =>
  [
    [t.a, 2],
    [t.b, 1],
    [t.c, 0],
  ]
    .map(([coef, p], i) => {
      const tex = i === 0 ? term(coef, p, x) : `{{} ${coef < 0 ? "-" : "+"} ${mono(coef, p, x)}}`;
      return i < shown ? tex : `\\textcolor{transparent}{${tex}}`;
    })
    .join("");

// What's left once the greatest common factor - the number g and the power
// x^k - is out.
export function trinomialInner(t: Trinomial): { a: number; b: number; c: number; g: number; k: number } {
  const g = gcd(gcd(t.a, t.b), t.c);
  return { a: t.a / g, b: t.b / g, c: t.c / g, g, k: t.k ?? 0 };
}

// Why this trinomial can't be factored here, or null when it can.
export function trinomialError(t: Trinomial): string | null {
  const { a, b, c } = t;
  const k = t.k ?? 0;
  if (k + 2 > MAX_POWER) return `Powers above ${MAX_POWER} aren't supported here.`;
  if (a < 1) return "Factoring is supported when the first number is positive - try one like 2x² + 7x + 3.";
  if (b === 0 || c === 0) return "Factoring is supported for three terms, like x² + 5x + 6 or 2x² + 7x + 3.";
  const i = trinomialInner(t);
  if (i.a === 1 ? !factorNumbers(i.b, i.c) : !slipNumbers(i)) return "This one doesn't factor with whole numbers.";
  return null;
}

// ---------- taking out the common factor ----------
// The questions, the same for an expression and an equation: the number,
// the power of x, then each term divided by the factor. `row(j)` is the line
// "2x(2x² + 7x + 3)" with its first j terms written.
function gcfSteps(t: Trinomial, x: string, row: (shown: number) => GridRow, after: string): { steps: SolverStep[]; gx: string } {
  const { g, k, ...inner } = trinomialInner(t);
  const gx = `${g > 1 ? g : ""}${pow(x, k)}`;
  const steps: SolverStep[] = [];
  if (g > 1) {
    const divisors = [...Array(g).keys()].map((n) => n + 1).filter((d) => d > 1 && d < g && g % d === 0);
    steps.push({
      stepId: "gcf_number",
      // (with a power of x still to find, the line waits for it)
      rowUpdates: k > 0 ? [] : [{ slotId: "setup_gcf", row: row(0) }],
      prompt: `Before factoring, check for a GCF. What is the greatest number that goes into ${t.a}, ${t.b}, and ${t.c}?`,
      choices: withCorrect(`${g}`, dedup(`${g}`, [
        ...(divisors.length ? [{ text: `${divisors[divisors.length - 1]}`, tag: "not_the_greatest" }] : []),
        { text: "1", tag: "missed_the_gcf" },
        { text: `${g * 2}`, tag: "not_a_factor_of_every_term" },
      ], 2)),
      explanationOnCorrect: `${g} is the greatest number that goes into ${t.a}, ${t.b}, and ${t.c}${k > 0 ? "" : ", so it comes out in front"}.`,
    });
  }
  if (k > 0) {
    const powers = [k + 2, k + 1, k].map((p) => $(pow(x, p)));
    steps.push({
      stepId: "gcf_power",
      rowUpdates: [{ slotId: "setup_gcf", row: row(0) }],
      prompt: `${g > 1 ? "Every term also has" : "Before factoring, check for a GCF. Every term has"} ${$(x)} in it. What is the greatest power of ${$(x)} that goes into ${powers[0]}, ${powers[1]}, and ${powers[2]}?`,
      choices: withCorrect($(pow(x, k)), dedup($(pow(x, k)), [
        { text: $(pow(x, k + 2)), tag: "too_big_a_factor" },
        { text: $(pow(x, k + 1)), tag: "too_big_a_factor" },
        ...(k > 1 ? [{ text: $(pow(x, k - 1)), tag: "not_the_greatest" }] : [{ text: "1", tag: "missed_the_x" }]),
      ], 2)),
      explanationOnCorrect: `${$(pow(x, k))} is the lowest power here, so it goes into every term. ${g > 1 ? `The GCF is ${$(gx)}.` : "It comes out in front."}`,
    });
  }
  const parts: [number, number, number][] = [[t.a, 2, inner.a], [t.b, 1, inner.b], [t.c, 0, inner.c]];
  parts.forEach(([coef, p, q], j) => {
    // A term after the first is written with its sign - "+7x", "-3" - the way
    // it goes inside the parentheses, so the student sees the "+" has to be
    // written too.
    const opt = (n: number, pp: number) => $(j === 0 ? term(n, pp, x) : `${n < 0 ? "-" : "+"}${mono(n, pp, x)}`);
    const right = opt(q, p);
    steps.push({
      stepId: j === 0 ? "gcf_divide_term" : `gcf_divide_term_${j + 1}`,
      rowUpdates: [{ slotId: "setup_gcf", row: row(j + 1) }],
      prompt: `What is ${$(`${term(coef, p + k, x)} \\div ${gx}`)}?`,
      choices: withCorrect(right, dedup(right, [
        ...(k > 0 ? [{ text: opt(q, p + k), tag: "kept_the_x" }] : []),
        { text: opt(-q, p), tag: "sign_error" },
        ...(g > 1 ? [{ text: opt(coef * g, p), tag: "multiplied_instead" }] : []),
        ...(g > 1 ? [{ text: opt(coef, p), tag: "divided_only_the_x" }] : []),
        { text: opt(q + 1, p), tag: "arithmetic_slip" },
      ], 2)),
      explanationOnCorrect: `${$(`${term(coef, p + k, x)} \\div ${gx} = ${term(q, p, x)}`)}.${j === parts.length - 1 ? ` ${after}` : ""}`,
    });
  });
  return { steps, gx };
}

// ---------- factoring only ----------
export function buildTrinomialInstance(t: Trinomial, x: string = "x", method: LeadingMethod = "slip"): SolverInstance {
  const err = trinomialError(t);
  if (err) throw new Error(err);
  const { g, k, ...inner } = trinomialInner(t);
  const original = polyTex(t, x);
  const hasGcf = g > 1 || k > 0;

  let prelude: Prelude | undefined;
  let gx = "";
  if (hasGcf) {
    const row = (shown: number) => exprLine(`${gx}(${partialTex(inner, shown, x)})`);
    gx = `${g > 1 ? g : ""}${pow(x, k)}`;
    const made = gcfSteps(t, x, row, `So ${$(original)} is the same as ${$(`${gx}(${polyTex(inner, x)})`)}.`);
    prelude = { initialRow: exprLine(original), steps: made.steps, trinomial: { slotId: "setup_gcf", row: row(3) } };
  }

  // The common factor is written in front of every line of the work that
  // follows, so the last line - boxed - is the whole answer.
  const opts = { factorOnly: true, ...(hasGcf ? { front: gx } : {}) };
  const inst =
    inner.a === 1
      ? buildFactorInstance({ b: inner.b, c: inner.c }, x, prelude, opts)
      : (method === "australian" ? buildAustralianInstance : buildSlipInstance)(inner, x, prelude, opts);
  // (what loads into the typing box when this is picked as an example)
  return { ...inst, exampleLatex: original };
}

// ---------- the equation: every term has an x ----------
// Why this equation can't be done here, or null when it can.
export function polyEquationError(t: Trinomial): string | null {
  const err = trinomialError(t);
  if (err) return err;
  const i = trinomialInner(t);
  const nums = i.a === 1 ? factorNumbers(i.b, i.c) : slipNumbers(i);
  if (nums && nums[0] === nums[1]) return "Two of the answers come out the same here (a perfect square) - that kind isn't supported yet.";
  return null;
}

export function buildPolyEquationInstance(t: Trinomial, x: string = "x", method: LeadingMethod = "slip"): SolverInstance {
  const err = polyEquationError(t);
  if (err) throw new Error(err);
  const { g, k, ...inner } = trinomialInner(t);
  if (k < 1) throw new Error("no x to take out");
  const original = polyTex(t, x);
  const innerTex = polyTex(inner, x);
  const xk = pow(x, k);
  const gx = `${g > 1 ? g : ""}${xk}`;

  // The layout: one column of work on each side of an "or".
  //   right of it: the problem, then the quadratic and everything done to it;
  //   left of it:  the factor that came out, "2x = 0", solved in two lines.
  // So "2x = 0  or  2x² + 7x + 3 = 0" is one line, and "x = 0" sits beside
  // the quadratic's next line. (Cells 0-3 are the left equation, 4 the "or",
  // 5-8 the right one.)
  type Left = [string, string, string, string];
  const NONE: Left = [BLANK, BLANK, BLANK, BLANK];
  const row = (left: Left, or: boolean, term: string, extra?: Partial<GridRow>): GridRow => ({
    cells: [...left, or ? JOIN("or") : BLANK, term, BLANK, term === BLANK ? BLANK : REL(EQ), term === BLANK ? BLANK : "0"],
    // (each side is written across its two columns, so it ends right at its "=")
    spanNext: [0, 5],
    ...extra,
  });
  const rightLine = (term: string): GridRow => row(NONE, false, term);
  const gcfRow = (shown: number) => rightLine(`${gx}(${partialTex(inner, shown, x)})`);

  const { steps } = gcfSteps(t, x, gcfRow, `So it is ${$(`${gx}(${innerTex}) = 0`)}.`);

  // ---------- two factors multiply to 0 ----------
  // (the factor's own cell is wrapped in braces so that nothing later mistakes
  // a "2x²" there for the quadratic's leading term)
  const answerLeft: Left = [x, BLANK, REL(EQ), "0"];
  const answerLook = { successCols: [0, 2, 3], boxCols: [[0, 2, 3]] };
  // (a factor of just "x" is already its own answer: x = 0)
  const solvedAtOnce = g === 1 && k === 1;
  const pair = (left: Left, extra?: Partial<GridRow>) => row(left, true, innerTex, extra);
  const firstPair = solvedAtOnce ? pair(answerLeft, answerLook) : pair([`{${gx}}`, BLANK, REL(EQ), "0"]);
  const both = `${$(`${gx} = 0`)} or ${$(`${innerTex} = 0`)}`;
  steps.push({
    stepId: "factor_zero_product_gcf",
    rowUpdates: [{ slotId: "inner_equation", row: firstPair }],
    prompt: `If two factors multiply to 0, one of them has to be 0. Which two equations does ${$(`${gx}(${innerTex}) = 0`)} make?`,
    choices: withCorrect(both, [
      { text: `${$(`${innerTex} = 0`)} only`, tag: "divides_away_the_x" },
      { text: `${$(`${gx} = 0`)} only`, tag: "forgot_second_factor" },
    ]),
    explanationOnCorrect: `The only way a product is 0 is if one of the factors is 0. So ${both}.${solvedAtOnce ? " The first one is already an answer." : ""}`,
  });

  // ---------- the left equation: "2x = 0" down to "x = 0" ----------
  // The line under it is the quadratic's next line; the answer is written on
  // its left side (the quadratic's builder fills in the right side later).
  const nextSlot = inner.a === 1 ? "factored" : method === "australian" ? "aus_setup" : "slipped";
  const answerRow: GridRow = row(answerLeft, false, BLANK, answerLook);
  let lastPair = firstPair;
  if (g > 1) {
    const divided = pair([`\\dfrac{${gx}}{${g}}`, BLANK, REL(EQ), `\\dfrac{0}{${g}}`], { baseline: true });
    steps.push({
      stepId: "eliminate_coefficient",
      rowUpdates: [{ slotId: "inner_equation", row: divided }],
      prompt: `Start with ${$(`${gx} = 0`)}. What undoes multiplying ${$(xk)} by ${g}?`,
      choices: withCorrect(`Dividing both sides by ${g}`, [
        { text: `Multiplying both sides by ${g}`, tag: "confuses_inverse_operation" },
        { text: `Subtracting ${g} from both sides`, tag: "confuses_additive_and_multiplicative_inverse" },
      ]),
      explanationOnCorrect: `Dividing by ${g} undoes multiplying by ${g}.`,
    });
    // (both numbers crossed out: bold on top so the X finds it)
    const crossed = pair([`CROSSFRAC:\\dfrac{\\mathbf{${g}}${xk}}{\\mathbf{${g}}}`, BLANK, REL(EQ), `\\dfrac{0}{${g}}`], { baseline: true });
    steps.push({
      stepId: "confirm_coefficient_one",
      rowUpdates: [{ slotId: "inner_equation", row: crossed }],
      prompt: `What is ${$(`${g} \\div ${g}`)}?`,
      choices: withCorrect("1", [
        { text: "0", tag: "confuses_division_with_subtraction_pattern" },
        { text: `${g}`, tag: "forgot_to_apply_operation" },
      ]),
      explanationOnCorrect: `A number divided by itself is 1, so ${$(xk)} is alone.`,
    });
    lastPair = crossed;
    steps.push({
      stepId: "compute_value",
      rowUpdates: k === 1 ? [{ slotId: nextSlot, row: answerRow }] : [],
      prompt: `What is ${$(`0 \\div ${g}`)}?`,
      choices: withCorrect("0", [
        { text: `${g}`, tag: "forgot_to_apply_operation" },
        { text: "It can't be done", tag: "thinks_zero_cannot_be_divided" },
      ]),
      explanationOnCorrect: k === 1 ? `0 divided by any number is 0, so ${$(`${x} = 0`)}. That is one answer.` : `0 divided by any number is 0, so ${$(`${xk} = 0`)}.`,
    });
  }
  if (k > 1) {
    steps.push({
      stepId: "zero_power_root",
      rowUpdates: [{ slotId: nextSlot, row: answerRow }],
      prompt: `${$(`${xk} = 0`)}. What is ${$(x)}?`,
      choices: withCorrect($(`${x} = 0`), dedup($(`${x} = 0`), [
        { text: $(`${x} = 1`), tag: "thinks_one_makes_zero" },
        { text: $(`${x} = ${k}`), tag: "takes_the_power_as_the_answer" },
        { text: "No solution", tag: "thinks_zero_is_not_an_answer" },
      ], 2)),
      explanationOnCorrect: `Only 0 works: 0 multiplied by itself is still 0. That is one answer.`,
    });
  }

  // ---------- the quadratic, by the chosen method ----------
  const prelude: Prelude = { initialRow: rightLine(original), steps, trinomial: { slotId: "inner_equation", row: lastPair }, line: rightLine };
  const firstOwn = steps.length;
  const built = inner.a === 1 ? buildFactorInstance({ b: inner.b, c: inner.c }, x, prelude) : (method === "australian" ? buildAustralianInstance : buildSlipInstance)(inner, x, prelude);
  // The answer on the left stays there on every version of the line it shares
  // with the quadratic's work; and the factor pairs start level with the
  // quadratic, not with the top of the problem.
  const keepAnswer = (u: { slotId: string; row: GridRow | SolverInstance["initialRow"] }) => {
    const r = u.row as GridRow;
    if (!Array.isArray(r.cells)) return u;
    // (the right-hand column is as wide as the quadratic's longest line: on the
    // lines that split it into two equations, "x" stays right against its "+ 3")
    const placed = { ...r, alignRight: [5] };
    if (solvedAtOnce || u.slotId !== nextSlot) return { ...u, row: placed };
    return { ...u, row: { ...placed, cells: [...answerLeft, ...r.cells.slice(4)], ...answerLook } };
  };
  const inst: SolverInstance = {
    ...built,
    steps: built.steps.map((st, i) =>
      i < firstOwn
        ? st
        : {
            ...st,
            rowUpdates: st.rowUpdates.map(keepAnswer),
            ...(st.rowUpdatesOnShow ? { rowUpdatesOnShow: st.rowUpdatesOnShow.map(keepAnswer) } : {}),
            ...(st.sideList ? { sideList: { ...st.sideList, atSlot: "inner_equation" } } : {}),
          }
    ),
  };
  return { ...inst, exampleLatex: `${original} = 0` };
}

// ---------- practice problems ----------
// How many x's come out: usually none, sometimes one or two, now and then a
// big power (the highest power in a problem never passes MAX_POWER).
function practicePower(): number {
  const r = Math.random();
  if (r < 0.6) return 0;
  if (r < 0.82) return 1;
  if (r < 0.93) return 2;
  if (r < 0.98) return 3 + Math.floor(Math.random() * 4);
  return 10 + Math.floor(Math.random() * (MAX_POWER - 2 - 10 + 1));
}
// ax² + bx + c with a number in front of x², times a common factor about
// half the time: a number, a power of x, or both.
export function generateTrinomial(): Trinomial {
  for (;;) {
    const p = generateSlipProblem();
    const g = Math.random() < 0.3 ? [2, 3, 4, 5][Math.floor(Math.random() * 4)] : 1;
    if (Math.abs(g * p.b) > 60 || Math.abs(g * p.c) > 60 || g * p.a > 30) continue;
    return { a: g * p.a, b: g * p.b, c: g * p.c, k: practicePower() };
  }
}
export function generateTrinomialInstance(): SolverInstance {
  return buildTrinomialInstance(generateTrinomial());
}
// an equation where every term has an x
export function generatePolyEquation(): Trinomial {
  for (;;) {
    const t = generateTrinomial();
    const withX = { ...t, k: Math.max(1, t.k ?? 0) };
    if (!polyEquationError(withX)) return withX;
  }
}

// The practice page for solving ax² + bx + c = 0: mostly a quadratic, and
// now and then an equation whose terms all have an x.
export type LeadingPractice = { kind: "quad"; q: QuadInput } | { kind: "poly"; t: Trinomial };
export function generateLeadingPractice(): LeadingPractice {
  return Math.random() < 0.2 ? { kind: "poly", t: generatePolyEquation() } : { kind: "quad", q: generateLeadingProblem() };
}
export function buildLeadingPractice(p: LeadingPractice, method: LeadingMethod): SolverInstance {
  return p.kind === "poly" ? buildPolyEquationInstance(p.t, "x", method) : buildQuadraticInstance(p.q, "x", method);
}
