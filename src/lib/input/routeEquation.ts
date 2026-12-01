// Decides which skill a student's own problem belongs to, and builds it
// using that skill's existing step-by-step builder - the same builders
// the practice pages use, just fed the student's numbers instead of
// randomly generated ones.
//
// Matching is done on the problem's SURFACE shape (term order, which side
// the variable is on, how each coefficient was written), never on its
// simplified value, so the steps always start from exactly what the
// student typed. Anything that doesn't fit a skill cleanly gets a clear
// "not supported yet" message rather than a forced, rewritten version.

import type { SolverInstance } from "@/lib/skills/types";
import type { Fraction } from "@/lib/skills/fraction";
import { makeFraction, divFraction, mulFraction, negFraction } from "@/lib/skills/fraction";
import type { Orientation } from "@/lib/skills/isolateVariableCore";
import type { ComparisonSymbol } from "@/lib/skills/inequalityCore";
import { buildOneStepInstance as buildOneStepEq } from "@/lib/skills/oneStepEquations";
import { buildOneStepInstance as buildOneStepIneq } from "@/lib/skills/oneStepInequalities";
import { buildSolverInstance as buildTwoStepEq } from "@/lib/skills/twoStepEquations";
import { buildSolverInstance as buildTwoStepIneq } from "@/lib/skills/twoStepInequalities";
import { buildFractionSolverInstance as buildFracEq } from "@/lib/skills/fractionalCoefficients";
import { buildFractionSolverInstance as buildFracIneq } from "@/lib/skills/fractionalCoefficientsInequalities";
import { buildNonIntegerSolverInstance as buildNonIntEq } from "@/lib/skills/nonIntegerSolutions";
import { buildNonIntegerSolverInstance as buildNonIntIneq } from "@/lib/skills/nonIntegerSolutionsInequalities";
import { buildParenSolverInstance as buildParenEq } from "@/lib/skills/parenthesesEquations";
import { buildParenInequalitySolverInstance as buildParenIneq } from "@/lib/skills/parenthesesInequalities";
import { buildSolverInstance as buildCombineLike } from "@/lib/skills/combiningLikeTerms";
import { buildSolverInstance as buildBothSides } from "@/lib/skills/variablesBothSides";
import { buildSolverInstance as buildBothSidesSpecial } from "@/lib/skills/variablesBothSidesInfiniteOrNoSolutions";
import { buildSolverInstance as buildMultiNoParen } from "@/lib/skills/multiStepEquationsNoParentheses";
import { buildSolverInstance as buildMultiWithParen } from "@/lib/skills/multiStepEquationsWithParentheses";
import type { SideSpec } from "@/lib/skills/multiStepEquationsCore";
import { buildProportionInstance } from "@/lib/skills/proportions";
import { buildDistributeNegativeInstance } from "@/lib/skills/distributeNegative";
import { buildDecimalPercentInstance } from "@/lib/skills/decimalPercent";
import { buildBothSidesInequalityInstance } from "@/lib/skills/variablesBothSidesInequalities";
import { buildCompoundInequalityInstance, solveCompound, twoPartSpecial } from "@/lib/skills/compoundInequalities";
import { buildLiteralInstance, solvableLetters } from "@/lib/skills/literalEquations";
import { buildPowerInstance } from "@/lib/skills/squareCubeRoots";
import { buildAbsInstance } from "@/lib/skills/absoluteValue";
import { buildAbsIneqInstance, absIneqAfter } from "@/lib/skills/absoluteValueInequalities";
import { buildSqInstance, sqValue } from "@/lib/skills/quadraticsSquareRoots";
import { buildQuadraticInstance, quadProblemError, quadSkill } from "@/lib/skills/quadraticsSetup";
import type { LeadingMethod } from "@/lib/skills/quadraticsSetup";
import { buildTrinomialInstance, trinomialError, trinomialInner, buildPolyEquationInstance, polyEquationError } from "@/lib/skills/factoringTrinomials";
import type { Trinomial } from "@/lib/skills/factoringTrinomials";
import { parseExpression, buildExpressionInstance } from "@/lib/skills/combiningExpressions";
import type { ExprProblem } from "@/lib/skills/combiningExpressions";
import { planLinearEquation } from "@/lib/skills/linearGeneral";
import type { CompoundInequality, InequalityPart } from "@/lib/skills/compoundInequalities";
import { buildOneStepRationalInstance } from "@/lib/skills/oneStepRational";
import type { RationalMode } from "@/lib/skills/oneStepRational";
import { buildEliminationSolverInstance } from "@/lib/skills/systemsElimination";
import { buildSubstitutionInstanceTwoTrack } from "@/lib/skills/systemsSubstitutionHorizontal";
import { parseInput } from "./parseEquation";
import type { ParsedEquation, SurfaceTerm, VarTerm, ConstTerm, ParenTerm, Relation } from "./parseEquation";
import { validateInstance, blockingIssues } from "./validateInstance";

// ---------- public types ----------

export interface SkillInfo {
  id: string;
  name: string; // shown above the grid, same as the practice page's label
  href: string; // that skill's practice page
}

export interface SolveOption {
  id: string;
  label: string; // e.g. "Substitution" - only shown when there's a choice
  skill: SkillInfo;
  instance: SolverInstance;
}

export type RouteResult =
  | { ok: true; latex: string; options: SolveOption[] }
  | { ok: false; error: string; latex?: string };

export const SKILLS = {
  oneStepEq: { id: "oneStepEq", name: "One-step equations", href: "/solve/one-step-equations" },
  oneStepIneq: { id: "oneStepIneq", name: "One-step inequalities", href: "/solve/one-step-inequalities" },
  twoStepEq: { id: "twoStepEq", name: "Two-step equations", href: "/solve/two-step-equations" },
  twoStepIneq: { id: "twoStepIneq", name: "Two-step inequalities", href: "/solve/two-step-inequalities" },
  fracEq: { id: "fracEq", name: "Fractional coefficients", href: "/solve/fractional-coefficients" },
  clearFractions: { id: "clearFractions", name: "Equations with fractions", href: "/solve/clearing-fractions" },
  fracIneq: { id: "fracIneq", name: "Fractional coefficients (inequalities)", href: "/solve/fractional-coefficients-inequalities" },
  nonIntEq: { id: "nonIntEq", name: "Fraction / decimal solutions", href: "/solve/non-integer-solutions" },
  nonIntIneq: { id: "nonIntIneq", name: "Fraction / decimal solutions (inequalities)", href: "/solve/non-integer-inequalities" },
  oneStepRational: { id: "oneStepRational", name: "One-step equations with fractions & decimals", href: "/solve/one-step-fractions-decimals" },
  absEq: { id: "absEq", name: "Absolute value equations", href: "/solve/absolute-value-equations" },
  absIneq: { id: "absIneq", name: "Absolute value inequalities", href: "/solve/absolute-value-inequalities" },
  quadSqrt: { id: "quadSqrt", name: "Quadratics by square roots", href: "/solve/quadratics-square-roots" },
  quadFactor: { id: "quadFactor", name: "Quadratics by factoring", href: "/solve/quadratics-factoring" },
  quadSlip: { id: "quadSlip", name: "Quadratics by factoring (ax² + bx + c)", href: "/solve/quadratics" },
  factorExpr: { id: "factorExpr", name: "Factoring trinomials (ax² + bx + c)", href: "/solve/factoring-trinomials" },
  quadAus: { id: "quadAus", name: "Quadratics by factoring: Australian method", href: "/solve/quadratics" },
  exprCombine: { id: "exprCombine", name: "Combining like terms (expressions)", href: "/solve/combining-like-terms-expressions" },
  roots: { id: "roots", name: "Square & cube roots", href: "/solve/square-and-cube-roots" },
  literal: { id: "literal", name: "Literal equations", href: "/solve/literal-equations" },
  multiIneq: { id: "multiIneq", name: "Multi-step inequalities", href: "/solve/multi-step-inequalities" },
  compoundIneq: { id: "compoundIneq", name: "Compound inequalities", href: "/solve/compound-inequalities" },
  bothSidesIneq: { id: "bothSidesIneq", name: "Inequalities with variables on both sides", href: "/solve/variables-both-sides-inequalities" },
  decPct: { id: "decPct", name: "Decimal & percent equations", href: "/solve/decimal-percent-equations" },
  distNeg: { id: "distNeg", name: "Distributing a negative", href: "/solve/distributing-a-negative" },
  proportion: { id: "proportion", name: "Proportions", href: "/solve/proportions" },
  parenEq: { id: "parenEq", name: "Equations with parentheses", href: "/solve/parentheses-equations" },
  parenIneq: { id: "parenIneq", name: "Inequalities with parentheses", href: "/solve/parentheses-inequalities" },
  combineLike: { id: "combineLike", name: "Combining like terms", href: "/solve/combining-like-terms" },
  bothSides: { id: "bothSides", name: "Variables on both sides", href: "/solve/variables-both-sides" },
  bothSidesSpecial: {
    id: "bothSidesSpecial",
    name: "Variables on both sides: infinite or no solutions",
    href: "/solve/variables-both-sides-infinite-or-no-solutions",
  },
  multiNoParen: { id: "multiNoParen", name: "Multi-step equations", href: "/solve/multi-step-equations-no-parentheses" },
  multiWithParen: {
    id: "multiWithParen",
    name: "Multi-step equations with parentheses",
    href: "/solve/multi-step-equations-with-parentheses",
  },
  elimination: { id: "elimination", name: "Systems of equations: elimination", href: "/solve/systems-elimination" },
  substitution: { id: "substitution", name: "Systems of equations: substitution", href: "/solve/systems-substitution" },
} satisfies Record<string, SkillInfo>;

// The two ways to work a problem with fractions in it (the labels on the
// "Solve by" buttons). Without a calculator, the denominators are cleared
// with the LCD first (or, when the only fraction is the number in front of
// the variable, both sides are multiplied by its reciprocal); with one, the
// fractions stay and the student divides.
export const FRACTION_METHODS = [
  { id: "fractions-lcd", method: "lcd", label: "No Calculator" },
  { id: "fractions-calculator", method: "calculator", label: "Calculator" },
] as const;

const SAFETY_MESSAGE =
  "This problem fits one of the skills, but a few of its steps wouldn't come out right with these exact numbers yet (this usually happens with special values like 1 or -1), so I'd rather not show them. Try a similar problem with different numbers.";

// ---------- small helpers ----------

class NotSupported extends Error {}
const fail = (msg: string): never => {
  throw new NotSupported(msg);
};

const val = (f: Fraction) => f.num / f.den;
const isInt = (f: Fraction) => f.den === 1;
const isZero = (f: Fraction) => f.num === 0;
const isVar = (t: SurfaceTerm): t is VarTerm => t.kind === "var";
const isConst = (t: SurfaceTerm): t is ConstTerm => t.kind === "const";
const isParen = (t: SurfaceTerm): t is ParenTerm => t.kind === "paren";
const sideHasVar = (side: SurfaceTerm[]) => side.some((t) => isVar(t) || (isParen(t) && t.inner.some(isVar)));
// A plain integer-coefficient term: "3x", "-x", "7" - the only kind the
// multi-term skills know how to draw.
const isPlainInt = (t: SurfaceTerm) =>
  (isConst(t) && isInt(t.value) && t.style === "int") || (isVar(t) && t.form === "multiply" && isInt(t.coef) && t.coefStyle === "int");

const SYMBOL: Record<Exclude<Relation, "=">, ComparisonSymbol> = { "<": "<", ">": ">", "<=": "\\leq", ">=": "\\geq" };

// The numbers the builders take for decimals must be exact enough to
// print back out the way they were typed (2.5, not 2.4999999).
function decimalOK(f: Fraction): boolean {
  let d = f.den;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

// Linear total of one side: coefficient of the variable and the constant.
function sideTotals(side: SurfaceTerm[]): { coef: Fraction; constant: Fraction } {
  let coef = makeFraction(0, 1);
  let constant = makeFraction(0, 1);
  const add = (a: Fraction, b: Fraction) => makeFraction(a.num * b.den + b.num * a.den, a.den * b.den);
  for (const t of side) {
    if (isConst(t)) constant = add(constant, t.value);
    else if (isVar(t)) coef = add(coef, t.coef);
    else
      for (const inner of t.inner) {
        if (isConst(inner)) constant = add(constant, mulFraction(t.m, inner.value));
        else coef = add(coef, mulFraction(t.m, inner.coef));
      }
  }
  return { coef, constant };
}

const NOT_YET_INEQUALITY =
  "This kind of inequality isn't supported yet. Right now inequalities can be one-step, two-step, or a single set of parentheses, like 3(x + 2) > 12.";
const NOT_YET_GENERAL =
  "This problem is a shape I can't walk through step by step yet. Try a one-step, two-step, parentheses, combining-like-terms, or variables-on-both-sides equation.";
const INTEGER_ANSWER_ONLY =
  "This problem's answer isn't a whole number, and fraction or decimal answers are only supported for problems shaped like ax + b = c right now.";

// ---------- single equation / inequality ----------

// The narrow skills first; anything they can't take (another arrangement
// of parentheses or like terms, a fraction answer, a variable that cancels)
// goes to the general planner, which works through any linear equation or
// inequality in the same layout. Its own limits keep the original message.
function routeSingleOrPlan(eq: ParsedEquation): Built {
  try {
    return routeSingle(eq);
  } catch (e) {
    if (!(e instanceof NotSupported) || eq.variables.length !== 1) throw e;
    const rel = eq.relation === "=" ? null : SYMBOL[eq.relation];
    const plan = planLinearEquation(eq.left, eq.right, eq.variables[0], rel);
    if (!plan) throw e;
    const skill = plan.clearedFractions ? SKILLS.clearFractions : plan.inequality ? SKILLS.multiIneq : plan.hasParens ? SKILLS.multiWithParen : SKILLS.multiNoParen;
    return { skill, instance: plan.instance };
  }
}

interface Built {
  skill: SkillInfo;
  instance: SolverInstance;
}

// Terms the builders would have to draw as "+ 0" or "0x".
function checkNoZeroTerms(eq: ParsedEquation) {
  // A side that is just "0" (like 2x - 6 = 0) is fine - it's only a 0
  // sitting alongside other terms ("x + 0", "0x") that can't be drawn.
  const loneZero = (side: SurfaceTerm[]) => side.length === 1 && isConst(side[0]) && isZero(side[0].value);
  const terms = [...eq.left, ...eq.right]
    .filter((t, i, all) => !(loneZero(i < eq.left.length ? eq.left : eq.right) && all.length > 1 && isConst(t) && isZero(t.value)))
    .flatMap((t) => (isParen(t) ? t.inner : [t]));
  if (terms.some((t) => (isConst(t) && isZero(t.value)) || (isVar(t) && isZero(t.coef))) || [...eq.left, ...eq.right].some((t) => isParen(t) && isZero(t.m))) {
    fail("There's a term equal to 0 in the problem (like + 0 or 0x). Remove it and try again.");
  }
  for (const side of [eq.left, eq.right]) {
    const vars = side.filter(isVar);
    const consts = side.filter(isConst);
    const sum = (fs: Fraction[]) => fs.reduce((a, b) => makeFraction(a.num * b.den + b.num * a.den, a.den * b.den), makeFraction(0, 1));
    for (const name of new Set(vars.map((t) => t.name))) {
      const same = vars.filter((t) => t.name === name);
      if (same.length >= 2 && isZero(sum(same.map((t) => t.coef)))) {
        fail("The variable terms on one side add up to 0, which isn't supported yet. Cancel them out first, then try again.");
      }
    }
    if (consts.length >= 2 && isZero(sum(consts.map((t) => t.value)))) {
      fail("The numbers on one side add up to 0, which isn't supported yet. Cancel them out first, then try again.");
    }
  }
}

const ZERO_ANSWER =
  "Problems whose answer is 0 aren't supported yet. The steps check your work partly by the answer's sign, and 0 doesn't have one. Try a problem with a nonzero answer.";


// One-step equations with fraction or decimal numbers (equations only).
// Decimal mode needs every number - the answer included - to be an exact
// decimal; fraction mode can't have decimals in it.
function rationalMode(eq: ParsedEquation, values: Fraction[]): RationalMode {
  // (eq.usesDecimal also counts a fraction coefficient, so look directly.)
  const terms = [...eq.left, ...eq.right];
  const hasDecimal = terms.some((t) => (t.kind === "const" && t.style === "decimal") || (t.kind === "var" && t.coefStyle === "decimal"));
  const hasFraction = terms.some((t) => (t.kind === "const" && t.style === "fraction") || (t.kind === "var" && (t.form === "fraction" || t.coefStyle === "fraction")));
  if (hasDecimal && hasFraction) fail("Mixing decimals with fractions isn't supported yet.");
  if (hasDecimal) {
    if (!values.every(decimalOK)) fail("The answer to this one is a repeating decimal, which isn't supported yet. Try it with fractions instead.");
    return "decimal";
  }
  return "fraction";
}
function rationalOneStep(
  eq: ParsedEquation,
  kind: "add" | "mul" | "div",
  k: Fraction,
  c: Fraction,
  solution: Fraction,
  variableFirst: boolean,
  orientation: Orientation,
  v: string
): Built {
  const mode = rationalMode(eq, [k, c, solution]);
  return {
    skill: SKILLS.oneStepRational,
    instance: buildOneStepRationalInstance({ mode, kind, k, rhs: c, variableFirst, orientation }, v),
  };
}

// A mixed number anywhere in the problem ("2 1/2x + 3 = 8"): the narrow
// skills would redraw it as a fraction or a decimal, so these go straight
// to the general planner, which rewrites it as an improper fraction first.
const hasMixed = (terms: SurfaceTerm[]): boolean =>
  terms.some((t) => (isConst(t) ? t.style === "mixed" : isVar(t) ? t.coefStyle === "mixed" : t.mStyle === "mixed" || hasMixed(t.inner)));
const MIXED_NOT_YET =
  "Mixed numbers are supported in equations and inequalities made of whole numbers and fractions, like 2 1/2x + 3 = 8 (without parentheses or decimals). Try rewriting the problem in that form.";

function routeSingle(eq: ParsedEquation): Built {
  if (hasMixed([...eq.left, ...eq.right])) fail(MIXED_NOT_YET);
  checkNoZeroTerms(eq);
  const v = eq.variables[0];
  const isIneq = eq.relation !== "=";
  const A = eq.linear.coefs[v] ?? makeFraction(0, 1);
  const leftHasVar = sideHasVar(eq.left);
  const rightHasVar = sideHasVar(eq.right);

  // ----- variable on both sides -----
  if (!isZero(A) && isZero(eq.linear.constant)) fail(ZERO_ANSWER);

  if (leftHasVar && rightHasVar) {
    if (isIneq) return routeBothSidesInequality(eq, v);
    return routeBothSides(eq, v);
  }

  if (isZero(A)) fail("The variable cancels out of this problem, so there's nothing to solve for.");
  const solution = divFraction(negFraction(eq.linear.constant), A);

  const exprLeft = leftHasVar;
  const E = exprLeft ? eq.left : eq.right;
  const C = exprLeft ? eq.right : eq.left;
  const orientation: Orientation = exprLeft ? "expressionLeft" : "expressionRight";
  const symbol = isIneq ? SYMBOL[eq.relation as Exclude<Relation, "=">] : null;
  if (isIneq && E.some((t) => isVar(t) && t.form === "multiply" && val(t.coef) === -1)) {
    fail(`Inequalities where the variable is just -${v} (a coefficient of -1) aren't supported yet. Equations like -${v} + 5 = 2 work, and so do inequalities like -2${v} + 5 > 1.`);
  }

  const singleConstSide = C.length === 1 && isConst(C[0]);
  if (!singleConstSide) {
    if (isIneq) fail(NOT_YET_INEQUALITY);
    return routeMultiStepNoParen(eq, v);
  }
  const c = (C[0] as ConstTerm).value;

  // ----- one term on the variable side: ax, x/a, (n/d)x, m(nx + p) -----
  if (E.length === 1) {
    const t = E[0];
    if (isParen(t)) return routeParen(t, c, orientation, solution, symbol, v);
    if (!isVar(t)) fail(NOT_YET_GENERAL);
    const term = t as VarTerm;

    if (term.form === "multiply" && val(term.coef) === 1) {
      fail(`This is already solved: ${v} is by itself on one side.`);
    }

    if (term.form === "divide") {
      if (term.negatedNumerator) {
        fail(`A negative sign in front of a division like -${v}/4 isn't supported yet. You can type it as ${v}/(-4) instead, which means the same thing.`);
      }
      if (!isInt(c) || C[0].kind !== "const" || (C[0] as ConstTerm).style !== "int") {
        if (!isIneq && term.divisor! > 0 && (C[0] as ConstTerm).style === "decimal") {
          return rationalOneStep(eq, "div", makeFraction(term.divisor!, 1), c, solution, true, orientation, v);
        }
        fail("Division problems with a fraction or decimal on the other side aren't supported yet.");
      }
      const a = term.divisor!;
      const inst = { variant: "multiplicative" as const, a, b: 0, form: "divide" as const, variableFirst: true, orientation, rhs: val(c) };
      return isIneq
        ? { skill: SKILLS.oneStepIneq, instance: buildOneStepIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
        : { skill: SKILLS.oneStepEq, instance: buildOneStepEq({ ...inst, solution: val(solution) }, v) };
    }

    if (term.form === "multiply") {
      const a = term.coef;
      const cleanCoef = a.den === 1 || (a.den === 2 && term.coefStyle === "decimal");
      if (cleanCoef && isInt(solution) && decimalOK(c)) {
        const inst = { variant: "multiplicative" as const, a: val(a), b: 0, form: "multiply" as const, variableFirst: true, orientation, rhs: val(c) };
        return isIneq
          ? { skill: SKILLS.oneStepIneq, instance: buildOneStepIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
          : { skill: SKILLS.oneStepEq, instance: buildOneStepEq({ ...inst, solution: val(solution) }, v) };
      }
      // A whole number times x equal to a fraction ("3x = 1/2"): dividing a
      // fraction by 3 in place would stack a fraction on a fraction, so it
      // goes with the other fraction problems (clear the denominator, or
      // keep it and use a calculator).
      if (isInt(a) && term.coefStyle === "int" && (C[0] as ConstTerm).style === "fraction") fail(NOT_YET_GENERAL);
      if (!isIneq) return rationalOneStep(eq, "mul", a, c, solution, true, orientation, v);
      fail(
        isInt(solution)
          ? "Decimal coefficients are only supported when they end in .5 (like 2.5x) right now."
          : "This one-step problem has a fraction or decimal answer, which isn't supported yet. Fraction and decimal answers work for two-step problems like 3x + 2 = 9."
      );
    }

    if (term.form === "fraction" && !isIneq) return rationalOneStep(eq, "mul", term.coef, c, solution, true, orientation, v);
    fail("A one-step inequality with a fraction coefficient (like (2/3)x < 4) isn't supported yet. Fraction coefficients work for two-step inequalities, like (2/3)x + 1 < 5.");
  }

  // ----- variable term + constant: x + b, ax + b, x/a + b, (n/d)x + b -----
  if (E.length === 2 && E.filter(isVar).length === 1 && E.filter(isConst).length === 1) {
    const term = E.find(isVar)!;
    const constTerm = E.find(isConst)!;
    const b = constTerm.value;
    const variableFirst = isVar(E[0]);
    const allInt = isInt(b) && isInt(c) && constTerm.style === "int" && (C[0] as ConstTerm).style === "int";

    // x + b = c  ->  one-step (addition/subtraction)
    if (term.form === "multiply" && val(term.coef) === 1) {
      if (!allInt) {
        if (isIneq) fail("One-step addition and subtraction inequalities with fractions or decimals aren't supported yet.");
        return rationalOneStep(eq, "add", b, c, solution, variableFirst, orientation, v);
      }
      const inst = { variant: "additive" as const, a: 1, b: val(b), form: "multiply" as const, variableFirst, orientation, rhs: val(c) };
      return isIneq
        ? { skill: SKILLS.oneStepIneq, instance: buildOneStepIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
        : { skill: SKILLS.oneStepEq, instance: buildOneStepEq({ ...inst, solution: val(solution) }, v) };
    }

    if (term.form === "divide") {
      if (term.negatedNumerator) {
        fail(`A negative sign in front of a division like -${v}/4 isn't supported yet. You can type it as ${v}/(-4) instead, which means the same thing.`);
      }
      if (!allInt) fail("Division problems with fractions or decimals elsewhere in them aren't supported yet.");
      const inst = { a: term.divisor!, b: val(b), form: "divide" as const, variableFirst, orientation, rhs: val(c) };
      return isIneq
        ? { skill: SKILLS.twoStepIneq, instance: buildTwoStepIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
        : { skill: SKILLS.twoStepEq, instance: buildTwoStepEq({ ...inst, solution: val(solution) }, v) };
    }

    if (term.form === "fraction") {
      if (!allInt) fail("Fraction coefficients are supported when the other numbers are whole numbers.");
      if (!isInt(solution)) fail("Problems with a fraction coefficient AND a fraction answer aren't supported yet.");
      const inst = { n: term.coef.num, d: term.coef.den, b: val(b), variableFirst, orientation, rhs: val(c) };
      return isIneq
        ? { skill: SKILLS.fracIneq, instance: buildFracIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
        : { skill: SKILLS.fracEq, instance: buildFracEq({ ...inst, solution: val(solution) }, v) };
    }

    // multiply form: ax + b = c
    const a = term.coef;
    const halfCoef = a.den === 2 && term.coefStyle === "decimal";
    // Same numbers the two-step generator uses: whole-number or ".5"
    // coefficient, whole-number constant, and (with a ".5" coefficient) a
    // right side that can end in .5 too.
    const cOK = allInt || (halfCoef && isInt(b) && constTerm.style === "int" && c.den <= 2 && (isInt(c) || (C[0] as ConstTerm).style === "decimal"));
    if ((isInt(a) || halfCoef) && cOK && isInt(solution)) {
      const inst = { a: val(a), b: val(b), form: "multiply" as const, variableFirst, orientation, rhs: val(c) };
      return isIneq
        ? { skill: SKILLS.twoStepIneq, instance: buildTwoStepIneq({ ...inst, boundary: val(solution), origSymbol: symbol! }, v) }
        : { skill: SKILLS.twoStepEq, instance: buildTwoStepEq({ ...inst, solution: val(solution) }, v) };
    }
    if (isInt(a) && term.coefStyle === "int") {
      // A fraction/decimal answer, or fraction/decimal constants.
      if (eq.usesDecimal && (!decimalOK(b) || !decimalOK(c))) fail("Mixing decimals with fractions isn't supported yet.");
      const mode = eq.usesDecimal ? ("decimal" as const) : ("fraction" as const);
      // A whole number in front of the variable is undone by dividing by it
      // ("3x = -5" -> divide both sides by 3 -> x = -5/3), never by
      // multiplying by 1/3 - so these go through the general planner. With
      // fractions among the other numbers, that's the fractions skill (clear
      // the denominators, or keep them and use a calculator).
      if (mode === "fraction") {
        const plan = planLinearEquation(eq.left, eq.right, v, symbol);
        // (numbers the planner can't lay out cleanly keep the older steps)
        if (plan && blockingIssues(validateInstance(plan.instance, [v])).length === 0) return { skill: plan.clearedFractions ? SKILLS.clearFractions : isIneq ? SKILLS.nonIntIneq : SKILLS.nonIntEq, instance: plan.instance };
      }
      const inst = { mode, a: val(a), b, variableFirst, orientation, rhs: c };
      return isIneq
        ? { skill: SKILLS.nonIntIneq, instance: buildNonIntIneq({ ...inst, boundary: solution, origSymbol: symbol! }, v) }
        : { skill: SKILLS.nonIntEq, instance: buildNonIntEq({ ...inst, solution }, v) };
    }
    // Decimals throughout (0.4x + 1.5 = 3.1): the decimal & percent skill.
    const anyFractionStyle = [term, constTerm, C[0]].some(
      (t) => (t.kind === "const" && t.style === "fraction") || (t.kind === "var" && (t.form !== "multiply" || t.coefStyle === "fraction"))
    );
    if (!isIneq && !anyFractionStyle && [a, b, c, solution].every(decimalOK) && !isZero(b)) {
      return {
        skill: SKILLS.decPct,
        instance: buildDecimalPercentInstance({ kind: "twoStep", a, b, c, variableFirst, orientation }, v),
      };
    }
    if (isIneq) fail("Inequalities with decimal coefficients (like 0.4x + 1.5 < 3.1) aren't supported yet.");
    if (!anyFractionStyle && !decimalOK(solution)) fail("The answer to this one is a repeating decimal, which isn't supported yet.");
    fail("Decimal coefficients are only supported when they end in .5 (like 2.5x) and the answer is a whole number.");
  }

  // ----- several terms on the variable side -----
  if (isIneq) fail(NOT_YET_INEQUALITY);
  // k - m(nx + p) = q: subtracting a group (distributing a negative).
  if (E.length === 2 && isConst(E[0]) && isParen(E[1])) {
    const pt = E[1] as ParenTerm;
    const [nTerm, pTerm] = pt.inner;
    const ok =
      isPlainInt(E[0]) &&
      isInt(pt.m) &&
      pt.mStyle === "int" &&
      val(pt.m) < 0 &&
      pt.inner.length === 2 &&
      isVar(nTerm) &&
      isConst(pTerm) &&
      isPlainInt(nTerm) &&
      isPlainInt(pTerm) &&
      isInt(c);
    if (ok) {
      const k = val((E[0] as ConstTerm).value);
      const m = -val(pt.m);
      const n = val((nTerm as VarTerm).coef);
      const p = val((pTerm as ConstTerm).value);
      if (k - m * p === 0) fail("After distributing, the numbers on that side add up to 0, which isn't supported yet.");
      if (!isInt(solution)) fail(INTEGER_ANSWER_ONLY);
      return {
        skill: SKILLS.distNeg,
        instance: buildDistributeNegativeInstance({ kind: "subtractGroup", k, m, n, p, q: val(c), orientation }, v),
      };
    }
  }
  if (E.some(isParen)) fail("Parentheses combined with other terms on one side are only supported when the variable is on both sides, like 2(x + 3) = 4x - 2.");

  // a1x + a2x + b = c (exactly this order) -> combining like terms
  if (
    E.length === 3 &&
    isVar(E[0]) &&
    isVar(E[1]) &&
    isConst(E[2]) &&
    E.every(isPlainInt) &&
    isPlainInt(C[0]) &&
    !isZero(A) &&
    isInt(solution)
  ) {
    const a1 = val((E[0] as VarTerm).coef);
    const a2 = val((E[1] as VarTerm).coef);
    return {
      skill: SKILLS.combineLike,
      instance: buildCombineLike({ a1, a2, b: val((E[2] as ConstTerm).value), c: val(c), solution: val(solution), orientation }, v),
    };
  }
  return routeMultiStepNoParen(eq, v);
}

function routeParen(
  t: ParenTerm,
  c: Fraction,
  orientation: Orientation,
  solution: Fraction,
  symbol: ComparisonSymbol | null,
  v: string
): Built {
  const [nTerm, pTerm] = t.inner;
  // -(nx + p) = q: a lone minus sign is a multiplier of -1.
  if (
    !symbol &&
    val(t.m) === -1 &&
    t.inner.length === 2 &&
    isVar(nTerm) &&
    isConst(pTerm) &&
    isPlainInt(nTerm) &&
    isPlainInt(pTerm) &&
    isInt(c) &&
    isInt(solution)
  ) {
    const n = val((nTerm as VarTerm).coef);
    return {
      skill: SKILLS.distNeg,
      instance: buildDistributeNegativeInstance({ kind: "minusOne", n, p: val((pTerm as ConstTerm).value), q: val(c), orientation }, v),
    };
  }
  const shapeOK =
    t.inner.length === 2 &&
    isVar(nTerm) &&
    isConst(pTerm) &&
    isPlainInt(nTerm) &&
    isPlainInt(pTerm) &&
    isInt(t.m) &&
    t.mStyle === "int" &&
    Math.abs(val(t.m)) >= 2;
  if (!shapeOK) {
    fail(
      t.inner.length === 2 && isConst(nTerm)
        ? "Parentheses are supported when the variable term comes first inside them, like 3(x + 2)."
        : Math.abs(val(t.m)) < 2 && t.inner.length === 2
        ? "Parentheses with nothing (or just a minus sign) in front aren't supported yet - try distributing the -1 first."
        : "Parentheses are supported in the form m(nx + p), with whole numbers, like -2(3x - 4)."
    );
  }
  if (!isInt(c)) fail("Parentheses problems with a fraction or decimal on the other side aren't supported yet.");
  if (!isInt(solution)) fail(INTEGER_ANSWER_ONLY);
  const inst = { m: val(t.m), n: val((nTerm as VarTerm).coef), p: val((pTerm as ConstTerm).value), q: val(c), orientation };
  return symbol
    ? { skill: SKILLS.parenIneq, instance: buildParenIneq({ ...inst, boundary: val(solution), origSymbol: symbol }, v) }
    : { skill: SKILLS.parenEq, instance: buildParenEq({ ...inst, solution: val(solution) }, v) };
}

// Any mix of whole-number "ax" and "b" terms, up to 3 per side, in any
// order - the general multi-step layout keeps every term where it was.
function routeMultiStepNoParen(eq: ParsedEquation, v: string): Built {
  const all = [...eq.left, ...eq.right];
  if (all.some(isParen)) fail(NOT_YET_GENERAL);
  if (!all.every(isPlainInt)) fail("Problems with several terms are supported with whole-number coefficients and constants only, for now.");
  if (eq.left.length > 3 || eq.right.length > 3) fail("That's a lot of terms! Up to 3 terms on each side are supported right now.");

  const L = sideTotals(eq.left);
  const R = sideTotals(eq.right);
  const aLeft = val(L.coef);
  const aRight = val(R.coef);
  const bLeft = val(L.constant);
  const bRight = val(R.constant);
  if (aLeft === aRight) fail("The variable cancels out of this problem, so it has either no solution or infinitely many. That shape is only supported as ax + b = ax + c right now.");
  const solution = makeFraction(bRight - bLeft, aLeft - aRight);
  if (!isInt(solution)) fail(INTEGER_ANSWER_ONLY);
  // Same rule the multi-step generator follows: with the variable on both
  // sides, the answer gets written into the right side's constant column,
  // so that side needs a constant to begin with.
  if (aLeft !== 0 && aRight !== 0 && bRight === 0) {
    fail("With the variable on both sides, this layout needs a number on the right side too, like 3x + 4 = x + 10. Try moving the terms around so the right side has a constant.");
  }

  const toSide = (side: SurfaceTerm[], finalCoef: number, finalConst: number) => {
    const terms = side.map((t) =>
      isVar(t) ? { type: "x" as const, value: val(t.coef) } : { type: "const" as const, value: val((t as ConstTerm).value) }
    );
    const xi = terms.findIndex((t) => t.type === "x");
    const ci = terms.findIndex((t) => t.type === "const");
    return { terms, finalCoef, finalConst, xAnchorIndex: xi === -1 ? null : xi, constAnchorIndex: ci === -1 ? null : ci };
  };
  return {
    skill: SKILLS.multiNoParen,
    instance: buildMultiNoParen(
      {
        aLeft,
        aRight,
        bLeft,
        bRight,
        solution: val(solution),
        leftSide: toSide(eq.left, aLeft, bLeft),
        rightSide: toSide(eq.right, aRight, bRight),
      },
      v
    ),
  };
}


// ---------- compound inequalities ----------

// "ax + b" (or "ax", "x + b") with whole numbers, variable term first.
function middleParts(side: SurfaceTerm[], what: string): { a: number; b: number } {
  const ok =
    side.length >= 1 &&
    side.length <= 2 &&
    isVar(side[0]) &&
    (side.length === 1 || isConst(side[1])) &&
    side.every(isPlainInt);
  if (!ok) fail(`Compound inequalities are supported when ${what} looks like ax + b with whole numbers, like 2x + 1.`);
  const a = val((side[0] as VarTerm).coef);
  const b = side.length === 2 ? val((side[1] as ConstTerm).value) : 0;
  return { a, b };
}

const COMPOUND_SHAPE: Record<string, string> = {
  none: "These two inequalities have no numbers in common, so there's no solution - that kind isn't supported yet.",
  all: "Every number makes at least one of these true (all real numbers) - that kind isn't supported yet.",
  same: "Both parts point the same way, so this is really just one inequality - that kind isn't supported yet.",
};

function compoundFailure(p: CompoundInequality): never {
  if (p.kind === "sandwich") fail("The numbers on the two ends don't leave any room for the variable (no solution) - that kind isn't supported yet.");
  const parts = p.kind === "twoPart" ? [p.p1, p.p2] : [];
  const dirs = parts.map((q) => {
    const less = q.sym === "<" || q.sym === "\\leq";
    return q.a < 0 ? !less : less;
  });
  if (dirs[0] === dirs[1]) fail(COMPOUND_SHAPE.same);
  const ends = parts.map((q) => (q.rhs - q.b) / q.a);
  if (ends[0] === ends[1]) {
    fail(p.kind === "twoPart" && p.join === "and"
      ? `Only one number works here (${ends[0]}) - that kind isn't supported yet.`
      : `Every number except ${ends[0]} works here - that kind isn't supported yet.`);
  }
  return fail(p.kind === "twoPart" && p.join === "and" ? COMPOUND_SHAPE.none : COMPOUND_SHAPE.all);
}

function routeCompound(eqs: ParsedEquation[], join: "and" | "or" | undefined): Built {
  const vars = Array.from(new Set(eqs.flatMap((e) => e.variables)));
  if (vars.length !== 1) fail("A compound inequality should use just one variable.");
  const v = vars[0];
  if (eqs.some((e) => e.usesDecimal || e.usesFraction)) fail("Compound inequalities are supported with whole numbers for now.");
  let prob: CompoundInequality;
  if (eqs.length === 1 && eqs[0].sandwich) {
    const eq = eqs[0];
    const sw = eq.sandwich!;
    if (!isInt(sw.left) || !isInt(sw.right)) fail("Compound inequalities are supported with whole numbers for now.");
    const { a, b } = middleParts(eq.left, "the middle");
    const s1 = SYMBOL[eq.relation as Exclude<Relation, "=">];
    const s2 = SYMBOL[sw.relation2 as Exclude<Relation, "=">];
    const less = (s: ComparisonSymbol) => s === "<" || s === "\\leq";
    if (less(s1) !== less(s2)) fail("Both inequality signs should point the same way, like -3 < 2x + 1 <= 7.");
    prob = { kind: "sandwich", left: val(sw.left), s1, a, b, s2, right: val(sw.right) };
  } else {
    const parts: InequalityPart[] = eqs.map((eq) => {
      if (!sideHasVar(eq.left) || sideHasVar(eq.right) || eq.right.length !== 1 || !isConst(eq.right[0]) || !isPlainInt(eq.right[0])) {
        fail("Write each part with the variable on the left and one whole number on the right, like 2x + 1 < 5 or 3x - 2 > 10.");
      }
      const { a, b } = middleParts(eq.left, "each side with the variable");
      return { a, b, sym: SYMBOL[eq.relation as Exclude<Relation, "=">], rhs: val((eq.right[0] as ConstTerm).value) };
    });
    prob = { kind: "twoPart", join: join ?? "and", p1: parts[0], p2: parts[1] };
  }
  const ans = solveCompound(prob);
  const special = ans ? null : twoPartSpecial(prob);
  if (!ans && !special) compoundFailure(prob);
  if (special) {
    if (prob.kind === "twoPart" && [prob.p1, prob.p2].some((q) => !Number.isInteger((q.rhs - q.b) / q.a))) {
      fail("This compound inequality's endpoints aren't whole numbers - that kind isn't supported yet.");
    }
    return { skill: SKILLS.compoundIneq, instance: buildCompoundInequalityInstance(prob, v) };
  }
  if (!Number.isInteger(ans!.lo) || !Number.isInteger(ans!.hi)) {
    fail("This compound inequality's endpoints aren't whole numbers - that kind isn't supported yet.");
  }
  return { skill: SKILLS.compoundIneq, instance: buildCompoundInequalityInstance(prob, v) };
}

// ax + b < cx + d, written in exactly that shape with whole numbers.
function routeBothSidesInequality(eq: ParsedEquation, v: string): Built {
  const simple = (side: SurfaceTerm[]) =>
    side.length === 2 && isVar(side[0]) && isConst(side[1]) && side.every(isPlainInt) && !isZero((side[1] as ConstTerm).value);
  if (!simple(eq.left) || !simple(eq.right)) {
    fail("Inequalities with the variable on both sides are supported in the form ax + b < cx + d, with whole numbers, like 5x - 3 < 2x + 9.");
  }
  const aLeft = val((eq.left[0] as VarTerm).coef);
  const aRight = val((eq.right[0] as VarTerm).coef);
  const bLeft = val((eq.left[1] as ConstTerm).value);
  const bRight = val((eq.right[1] as ConstTerm).value);
  if (aLeft === aRight) fail("The variable cancels out of this inequality, so it's either always true or never true - that kind isn't supported yet.");
  const boundary = makeFraction(bRight - bLeft, aLeft - aRight);
  if (!isInt(boundary)) fail(INTEGER_ANSWER_ONLY);
  if (isZero(boundary)) fail(ZERO_ANSWER);
  return {
    skill: SKILLS.bothSidesIneq,
    instance: buildBothSidesInequalityInstance(
      { aLeft, aRight, bLeft, bRight, symbol: SYMBOL[eq.relation as Exclude<Relation, "=">], boundary: val(boundary) },
      v
    ),
  };
}

function routeBothSides(eq: ParsedEquation, v: string): Built {
  const hasParen = [...eq.left, ...eq.right].some(isParen);
  const simple = (side: SurfaceTerm[]) =>
    side.length === 2 && isVar(side[0]) && isConst(side[1]) && side.every(isPlainInt) && !isZero((side[1] as ConstTerm).value);

  if (!hasParen && simple(eq.left) && simple(eq.right)) {
    const aLeft = val((eq.left[0] as VarTerm).coef);
    const aRight = val((eq.right[0] as VarTerm).coef);
    const bLeft = val((eq.left[1] as ConstTerm).value);
    const bRight = val((eq.right[1] as ConstTerm).value);
    if (aLeft === aRight) {
      return {
        skill: SKILLS.bothSidesSpecial,
        instance: buildBothSidesSpecial({ a: aLeft, bLeft, bRight, isIdentity: bLeft === bRight }, v),
      };
    }
    const solution = makeFraction(bRight - bLeft, aLeft - aRight);
    if (!isInt(solution)) fail(INTEGER_ANSWER_ONLY);
    if (Math.abs(aLeft) >= 2 && Math.abs(aRight) >= 2) {
      return { skill: SKILLS.bothSides, instance: buildBothSides({ aLeft, aRight, bLeft, bRight, solution: val(solution) }, v) };
    }
  }
  if (!hasParen) return routeMultiStepNoParen(eq, v);
  return routeMultiStepWithParen(eq, v);
}

function sideSpec(side: SurfaceTerm[]): SideSpec | null {
  const intVal = (f: Fraction) => (isInt(f) ? val(f) : null);
  const parenParts = (t: ParenTerm) => {
    if (t.inner.length !== 2 || !isVar(t.inner[0]) || !isConst(t.inner[1]) || !t.inner.every(isPlainInt)) return null;
    if (!isInt(t.m) || t.mStyle !== "int" || Math.abs(val(t.m)) < 2) return null;
    const p = val((t.inner[1] as ConstTerm).value);
    if (p === 0) return null;
    return { m: val(t.m), n: val((t.inner[0] as VarTerm).coef), p };
  };
  const [t0, t1, t2] = side;

  if (side.length === 2 && isVar(t0) && isConst(t1) && side.every(isPlainInt)) {
    const a = intVal(t0.coef)!;
    const b = intVal(t1.value)!;
    if (a === 0 || b === 0) return null;
    return { shape: "SIMPLE", finalCoef: a, finalConst: b };
  }
  if (side.length === 1 && isParen(t0)) {
    const pp = parenParts(t0);
    return pp && { shape: "PAREN", finalCoef: pp.m * pp.n, finalConst: pp.m * pp.p, ...pp };
  }
  if (side.length === 2 && isParen(t0) && isPlainInt(t1)) {
    const pp = parenParts(t0);
    if (!pp) return null;
    if (isVar(t1)) {
      const k = intVal(t1.coef)!;
      return { shape: "PAREN_PLUS_VAR", finalCoef: pp.m * pp.n + k, finalConst: pp.m * pp.p, ...pp, k };
    }
    const k = intVal((t1 as ConstTerm).value)!;
    return { shape: "PAREN_PLUS_CONST", finalCoef: pp.m * pp.n, finalConst: pp.m * pp.p + k, ...pp, k };
  }
  if (side.length === 3 && side.every(isPlainInt)) {
    if (isVar(t0) && isVar(t1) && isConst(t2)) {
      const a1 = intVal(t0.coef)!;
      const a2 = intVal(t1.coef)!;
      return { shape: "COMBINE_VAR", finalCoef: a1 + a2, finalConst: intVal(t2.value)!, a1, a2 };
    }
    if (isVar(t0) && isConst(t1) && isConst(t2)) {
      const b1 = intVal(t1.value)!;
      const b2 = intVal(t2.value)!;
      return { shape: "COMBINE_CONST", finalCoef: intVal(t0.coef)!, finalConst: b1 + b2, b1, b2 };
    }
  }
  return null;
}

function routeMultiStepWithParen(eq: ParsedEquation, v: string): Built {
  const leftSpec = sideSpec(eq.left);
  const rightSpec = sideSpec(eq.right);
  const SHAPES_HELP =
    "Each side should look like one of: ax + b, m(nx + p), m(nx + p) + kx, m(nx + p) + k, ax + bx + c, or ax + b + c - with the variable term first and whole numbers throughout.";
  if (!leftSpec || !rightSpec) fail(`This parentheses problem is a shape I can't walk through yet. ${SHAPES_HELP}`);
  const L = leftSpec!;
  const R = rightSpec!;
  if (L.finalCoef === 0 || R.finalCoef === 0) fail(`After simplifying, one side has no variable term left, which isn't supported in this layout yet. ${SHAPES_HELP}`);
  if (L.finalConst === 0 || R.finalConst === 0) fail("After simplifying, one side has no constant left, which isn't supported in this layout yet.");
  if (L.finalCoef === R.finalCoef) fail("The variable cancels out of this problem, so it has either no solution or infinitely many. That isn't supported with parentheses yet.");
  const solution = makeFraction(R.finalConst - L.finalConst, L.finalCoef - R.finalCoef);
  if (!isInt(solution)) fail(INTEGER_ANSWER_ONLY);
  return {
    skill: SKILLS.multiWithParen,
    instance: buildMultiWithParen(
      {
        aLeft: L.finalCoef,
        aRight: R.finalCoef,
        bLeft: L.finalConst,
        bRight: R.finalConst,
        solution: val(solution),
        leftSpec: L,
        rightSpec: R,
      },
      v
    ),
  };
}

// ---------- systems of two equations ----------

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
// Same "how much scaling does eliminating this variable take" measure the
// elimination skill uses to decide which variable is easier.
function tierAndWork(p: number, q: number) {
  if (Math.abs(p) === Math.abs(q)) return { tier: 0, work: 1, m1: 1, m2: 1 };
  const lcm = Math.abs(p * q) / gcd(p, q);
  const m1 = lcm / Math.abs(p);
  const m2 = lcm / Math.abs(q);
  return { tier: m1 === 1 || m2 === 1 ? 1 : 2, work: Math.max(m1, m2), m1, m2 };
}

// One method failing (a builder throwing, or its steps failing the
// safety check) shouldn't take the other method down with it.
function tryOption(options: SolveOption[], id: string, label: string, skill: SkillInfo, build: () => SolverInstance) {
  try {
    const instance = build();
    if (blockingIssues(validateInstance(instance, ["x", "y"])).length === 0) options.push({ id, label, skill, instance });
  } catch {
    // leave this method out
  }
}

function routeSystem(eqs: ParsedEquation[]): SolveOption[] {
  for (const e of eqs) if (e.relation !== "=") fail("Systems of inequalities aren't supported yet.");
  for (const e of eqs) checkNoZeroTerms(e);
  const vars = Array.from(new Set(eqs.flatMap((e) => e.variables))).sort();
  if (vars.length !== 2 || vars[0] !== "x" || vars[1] !== "y") {
    fail("Systems are supported with the variables x and y, written as ax + by = c.");
  }
  const rows = eqs.map((e) => {
    const [tx, ty] = e.left;
    const ok =
      e.left.length === 2 &&
      e.right.length === 1 &&
      isVar(tx) &&
      isVar(ty) &&
      tx.name === "x" &&
      ty.name === "y" &&
      isConst(e.right[0]) &&
      [tx, ty, e.right[0]].every(isPlainInt);
    if (!ok) {
      fail("Systems are supported when both equations are written as ax + by = c (x-term first, then y, with a whole number on the right). Rearrange each equation into that form first.");
    }
    return { a: val((tx as VarTerm).coef), b: val((ty as VarTerm).coef), c: val((e.right[0] as ConstTerm).value) };
  });
  const [{ a: a1, b: b1, c: c1 }, { a: a2, b: b2, c: d2 }] = rows;
  const det = a1 * b2 - a2 * b1;
  if (det === 0) fail("These two equations don't cross at exactly one point (they're parallel or the same line), so there isn't a single solution to walk through.");
  const xF = makeFraction(c1 * b2 - d2 * b1, det);
  const yF = makeFraction(a1 * d2 - a2 * c1, det);
  if (!isInt(xF) || !isInt(yF)) fail("This system's solution isn't a pair of whole numbers, which isn't supported yet.");
  const x0 = val(xF);
  const y0 = val(yF);
  if (x0 === 0 || y0 === 0) {
    fail("Systems where x or y equals 0 aren't supported yet. The steps check your work partly by each value's sign, and 0 doesn't have one.");
  }

  const options: SolveOption[] = [];

  // Substitution - only when exactly one coefficient is +-1, since the
  // first step asks which variable is easiest to isolate and needs a
  // single right answer.
  const unitSpots = [
    { eq: 1 as const, v: "x" as const, coef: a1 },
    { eq: 1 as const, v: "y" as const, coef: b1 },
    { eq: 2 as const, v: "x" as const, coef: a2 },
    { eq: 2 as const, v: "y" as const, coef: b2 },
  ].filter((s) => Math.abs(s.coef) === 1);
  if (unitSpots.length === 1 && (unitSpots[0].eq === 1 ? c1 : d2) !== 0) {
    const u = unitSpots[0];
    tryOption(options, "substitution", "Substitution", SKILLS.substitution, () =>
      buildSubstitutionInstanceTwoTrack({ a1, b1, c1, a2, b2, d2, isolateEq: u.eq, isolateVar: u.v, x0, y0 })
    );
  }

  // Elimination - eliminate whichever variable takes less scaling. On a
  // tie, either is fine (the skill accepts both answers for that
  // question), so x is used.
  const tx = tierAndWork(a1, a2);
  const ty = tierAndWork(b1, b2);
  const easier = (p: typeof tx, q: typeof tx) => p.tier < q.tier || (p.tier === q.tier && p.work < q.work);
  const eliminateVar: "x" | "y" = easier(ty, tx) ? "y" : "x";
  {
    const t = eliminateVar === "x" ? tx : ty;
    const [p, q] = eliminateVar === "x" ? [a1, a2] : [b1, b2];
    const operation = Math.sign(p) === Math.sign(q) ? ("subtract" as const) : ("add" as const);
    tryOption(options, "elimination", "Elimination", SKILLS.elimination, () =>
      buildEliminationSolverInstance({ a1, b1, c1, a2, b2, d2, eliminateVar, m1: t.m1, m2: t.m2, operation, x0, y0 })
    );
  }

  if (options.length === 0) fail(SAFETY_MESSAGE);
  return options;
}

// "2x² + 7x + 3" as typed: an x² term, then an x term, then a number, all
// whole numbers, one letter - or null for any other expression.
function trinomialOf(ex: ExprProblem): { t: Trinomial; x: string } | null {
  if (ex.terms.length !== 3) return null;
  const [t2, t1, t0] = ex.terms;
  if (ex.terms.some((t) => t.coef.den !== 1 || t.style !== "int")) return null;
  // (every term may also have the same power of x: 2x³ + 7x² + 3x)
  if (t2.vars.length !== 1 || t1.vars.length !== 1 || t0.vars.length > 1) return null;
  const x = t2.vars[0][0];
  const k = t0.vars.length ? t0.vars[0][1] : 0;
  if (t1.vars[0][0] !== x || (t0.vars.length && t0.vars[0][0] !== x)) return null;
  if (t2.vars[0][1] !== k + 2 || t1.vars[0][1] !== k + 1) return null;
  return { t: { a: t2.coef.num, b: t1.coef.num, c: t0.coef.num, k }, x };
}

// ---------- entry point ----------


export function routeInput(raw: string): RouteResult {
  // An expression with no equals or inequality sign ("3a - 4 + 5b - 1 + 7a - b"):
  // simplify it by combining like terms.
  const plain = raw.replace(/\\(left|right|mleft|mright|displaystyle)/g, "").trim();
  if (plain && !/[=<>≤≥≠%]|\\(le|ge|leq|geq|neq|lt|gt)(?![a-zA-Z])|\\(begin|text)/.test(plain) && /[a-zA-Z]/.test(plain.replace(/\\[a-zA-Z]+/g, ""))) {
    const ex = parseExpression(plain.replace(/\\[dt]?frac\s*(\d)\s*(\d)/g, "\\frac{$1}{$2}"));
    if (typeof ex === "string") return { ok: false, error: ex };
    // A trinomial written in order - "2x² + 7x + 3" - has nothing to
    // combine: it's a factoring problem.
    const tri = trinomialOf(ex);
    if (tri) {
      const err = trinomialError(tri.t);
      if (err) return { ok: false, error: err, latex: plain };
      const sk = SKILLS.factorExpr;
      const methods: [LeadingMethod, string][] = trinomialInner(tri.t).a === 1 ? [["slip", sk.name]] : [["slip", "Slip and slide method"], ["australian", "Australian method"]];
      return {
        ok: true,
        latex: plain,
        options: methods.map(([m, label]) => ({ id: `${sk.id}-${m}`, label, skill: sk, instance: buildTrinomialInstance(tri.t, tri.x, m) })),
      };
    }
    const instance = buildExpressionInstance(ex);
    return {
      ok: true,
      latex: plain,
      options: [{ id: SKILLS.exprCombine.id, label: SKILLS.exprCombine.name, skill: SKILLS.exprCombine, instance }],
    };
  }
  // An equation set equal to 0 whose terms all have an x - "4x³ + 14x² + 6x = 0":
  // the x comes out as a common factor, and x = 0 is one of the answers.
  const polyEq = plain.match(/^([^=<>]+?)\s*=\s*0$/);
  if (polyEq && /[a-zA-Z]/.test(polyEq[1].replace(/\\[a-zA-Z]+/g, ""))) {
    const ex = parseExpression(polyEq[1].trim());
    const tri = typeof ex === "string" ? null : trinomialOf(ex);
    if (tri && (tri.t.k ?? 0) > 0) {
      const err = polyEquationError(tri.t);
      if (err) return { ok: false, error: err, latex: plain };
      const options: SolveOption[] =
        trinomialInner(tri.t).a === 1
          ? [{ id: SKILLS.quadFactor.id, label: SKILLS.quadFactor.name, skill: SKILLS.quadFactor, instance: buildPolyEquationInstance(tri.t, tri.x) }]
          : [
              { id: SKILLS.quadSlip.id, label: "Slip and slide method", skill: SKILLS.quadSlip, instance: buildPolyEquationInstance(tri.t, tri.x, "slip") },
              { id: SKILLS.quadAus.id, label: "Australian method", skill: SKILLS.quadAus, instance: buildPolyEquationInstance(tri.t, tri.x, "australian") },
            ];
      return { ok: true, latex: plain, options };
    }
  }
  let parsed: ReturnType<typeof parseInput>;
  try {
    parsed = parseInput(raw);
  } catch {
    return { ok: false, error: "I couldn't read that problem. Check it for typos and try again." };
  }
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const eqs = parsed.equations;
  const join = parsed.join;
  const latex =
    eqs.length === 1
      ? eqs[0].latex
      : join
      ? eqs.map((e) => e.latex).join(`\\text{ ${join} }`)
      : `\\begin{cases} ${eqs.map((e) => e.latex).join(" \\\\ ")} \\end{cases}`;

  try {
    let options: SolveOption[];
    let variables: string[];
    if (eqs.length === 1 && eqs[0].quad) {
      // set up (one side 0, a GCF out), then leading 1 -> factoring,
      // anything else -> slip and slide
      const q = eqs[0].quad;
      const err = quadProblemError(q);
      if (err) fail(err);
      if (quadSkill(q) === "factor") {
        const sk = SKILLS.quadFactor;
        options = [{ id: sk.id, label: sk.name, skill: sk, instance: buildQuadraticInstance(q, eqs[0].variables[0]) }];
      } else {
        // a number in front of x²: two ways to factor it, the student's choice
        options = [
          { id: SKILLS.quadSlip.id, label: "Slip and slide method", skill: SKILLS.quadSlip, instance: buildQuadraticInstance(q, eqs[0].variables[0], "slip") },
          { id: SKILLS.quadAus.id, label: "Australian method", skill: SKILLS.quadAus, instance: buildQuadraticInstance(q, eqs[0].variables[0], "australian") },
        ];
      }
      variables = eqs[0].variables;
    } else if (eqs.length === 1 && eqs[0].sqRoot) {
      const sq = eqs[0].sqRoot;
      const k = sqValue(sq);
      if (!Number.isInteger(k)) fail("Getting the square by itself doesn't come out to a whole number here - try a problem like 2(x - 3)² + 1 = 33.");
      if (k === 0) fail("When the square equals 0, there's just one equation (like x - 3 = 0) - that kind isn't supported yet.");
      if (k > 0) {
        const r = Math.round(Math.sqrt(k));
        if (r * r !== k) fail(`${k} isn't a perfect square, so the answers would have a square root in them (like 3 ± √${k}) - that kind isn't supported yet.`);
        if (!Number.isInteger((r - sq.n) / sq.m) || !Number.isInteger((-r - sq.n) / sq.m)) fail("This problem's answers aren't whole numbers - that kind isn't supported yet.");
      }
      options = [{ id: SKILLS.quadSqrt.id, label: SKILLS.quadSqrt.name, skill: SKILLS.quadSqrt, instance: buildSqInstance(sq, eqs[0].variables[0]) }];
      variables = eqs[0].variables;
    } else if (eqs.length === 1 && eqs[0].absIneq) {
      const ab = eqs[0].absIneq;
      const { k } = absIneqAfter(ab);
      if (!Number.isInteger(k)) fail("Getting the absolute value by itself doesn't come out to a whole number here - try a problem like 2|x - 3| + 1 < 9.");
      if (k === 0) fail("When the absolute value is compared with 0, it doesn't split into two inequalities - that kind isn't supported yet.");
      if (k > 0 && (!Number.isInteger((k - ab.n) / ab.m) || !Number.isInteger((-k - ab.n) / ab.m))) {
        fail("This absolute value inequality's endpoints aren't whole numbers - that kind isn't supported yet.");
      }
      options = [{ id: SKILLS.absIneq.id, label: SKILLS.absIneq.name, skill: SKILLS.absIneq, instance: buildAbsIneqInstance(ab, eqs[0].variables[0]) }];
      variables = eqs[0].variables;
    } else if (eqs.length === 1 && eqs[0].abs) {
      const ab = eqs[0].abs;
      const k = (ab.c - ab.b) / ab.a;
      if (!Number.isInteger(k)) fail("Getting the absolute value by itself doesn't come out to a whole number here - try a problem like 2|x - 3| + 1 = 9.");
      if (k === 0) fail("When the absolute value equals 0, there's just one equation (like x - 3 = 0) - that kind isn't supported yet.");
      if (k > 0 && (!Number.isInteger((k - ab.n) / ab.m) || !Number.isInteger((-k - ab.n) / ab.m))) {
        fail("This absolute value equation's answers aren't whole numbers - that kind isn't supported yet.");
      }
      options = [{ id: SKILLS.absEq.id, label: SKILLS.absEq.name, skill: SKILLS.absEq, instance: buildAbsInstance(ab, eqs[0].variables[0]) }];
      variables = eqs[0].variables;
    } else     if (eqs.length === 1 && eqs[0].power) {
      const pw = eqs[0].power;
      const plain = pw.a === 1 && pw.b === 0;
      if (!plain && (pw.rhs.den !== 1 || (pw.rhs.num - pw.b) % pw.a !== 0)) {
        fail("With a number in front of x² or x³, the steps are supported when every step comes out to a whole number. Try a problem like 2x² + 3 = 53.");
      }
      options = [{ id: SKILLS.roots.id, label: SKILLS.roots.name, skill: SKILLS.roots, instance: buildPowerInstance(pw, eqs[0].variables[0]) }];
      variables = eqs[0].variables;
    } else     if (eqs.length === 1 && eqs[0].literal) {
      const lit = eqs[0].literal;
      const letters = solvableLetters(lit.left, lit.right);
      const target = parsed.target;
      if (target && !letters.includes(target)) {
        const present = eqs[0].variables.includes(target);
        fail(
          present
            ? `Solving this formula for ${target} isn't supported yet (it appears more than once, is squared, or is already by itself).`
            : `There's no ${target} in this formula.`
        );
      }
      const pick = target ? [target] : letters;
      if (pick.length === 0) fail("This formula doesn't have a letter that can be solved for in one go yet (each letter should appear just once).");
      options = pick.map((l) => ({
        id: `literal-${l}`,
        label: l,
        skill: SKILLS.literal,
        instance: buildLiteralInstance({ left: lit.left, right: lit.right, target: l }),
      }));
      variables = eqs[0].variables;
    } else if (join || eqs[0].sandwich) {
      const built = routeCompound(eqs, join);
      options = [{ id: built.skill.id, label: built.skill.name, ...built }];
      variables = eqs[0].variables;
    } else if (eqs.length === 2) {
      options = routeSystem(eqs);
      variables = ["x", "y"];
    } else {
      const eq = eqs[0];
      if (eq.variables.length > 1) {
        fail(`This has ${eq.variables.length} different variables (${eq.variables.join(", ")}). For a system, type two equations separated by a comma or a new line.`);
      }
      const built: Built = eq.percent
        ? { skill: SKILLS.decPct, instance: buildDecimalPercentInstance({ kind: "percentWord", ...eq.percent }, eq.variables[0]) }
        : eq.proportion
        ? { skill: SKILLS.proportion, instance: buildProportionInstance(eq.proportion, eq.variables[0]) }
        : routeSingleOrPlan(eq);
      options = [{ id: built.skill.id, label: built.skill.name, ...built }];
      // A problem with fractions in it can be worked two ways: without a
      // calculator (clearing the denominators first) or with one (keeping
      // the fractions). The student picks above the problem.
      // The same choice goes with the skills that multiply by a reciprocal
      // (a fraction in front of the variable, like 3/4x + 2 = 8): that's the
      // way to do it without a calculator; with one, the student divides.
      const terms = [...eq.left, ...eq.right];
      const hasDecimal = terms.some((t) => (isConst(t) ? t.style === "decimal" : isVar(t) ? t.coefStyle === "decimal" : t.mStyle === "decimal"));
      const fractionSkill =
        built.skill === SKILLS.clearFractions ||
        built.skill === SKILLS.fracEq ||
        built.skill === SKILLS.fracIneq ||
        (built.skill === SKILLS.oneStepRational && eq.usesFraction && !hasDecimal);
      if (fractionSkill && !eq.percent && !eq.proportion) {
        const rel = eq.relation === "=" ? null : SYMBOL[eq.relation];
        const calc = planLinearEquation(eq.left, eq.right, eq.variables[0], rel, "calculator");
        options = [{ id: FRACTION_METHODS[0].id, label: FRACTION_METHODS[0].label, ...built }];
        if (calc) options.push({ id: FRACTION_METHODS[1].id, label: FRACTION_METHODS[1].label, skill: built.skill, instance: calc.instance });
      }
      variables = eq.variables;
    }

    // Safety net: never show a problem whose generated steps look broken.
    const safe = options.filter((o) => blockingIssues(validateInstance(o.instance, variables)).length === 0);
    if (safe.length === 0) return { ok: false, error: SAFETY_MESSAGE, latex };
    return { ok: true, latex, options: safe };
  } catch (e) {
    if (e instanceof NotSupported) return { ok: false, error: e.message, latex };
    // A builder threw on numbers it wasn't designed for - same safety net.
    return { ok: false, error: SAFETY_MESSAGE, latex };
  }
}

// Exposed for tests: route without the safety net, to see raw builder output.
export const __test = { routeSingle, routeSystem };
