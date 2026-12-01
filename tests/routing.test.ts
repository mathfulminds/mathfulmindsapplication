// Phase 1, check 3: typed problems go to the right skill. Each line is a
// problem as a student would type it and the skill(s) it lands on today
// (several when the student is offered a choice of method). The expected
// values record the routing as it was before the solver redesign.
import { describe, expect, it } from "vitest";
import { parseInput } from "@/lib/input/parseEquation";
import { routeInput } from "@/lib/input/routeEquation";

const ROUTES: [typed: string, skills: string[]][] = [
  // one step
  ["x + 5 = 12", ["oneStepEq"]],
  ["x - 7 = 3", ["oneStepEq"]],
  ["3x = 15", ["oneStepEq"]],
  ["x/4 = 6", ["oneStepEq"]],
  ["-2x = 10", ["oneStepEq"]],
  ["12 = x + 5", ["oneStepEq"]],
  ["0.5x = 4", ["oneStepEq"]],
  ["x + 5 < 12", ["oneStepIneq"]],
  ["-3x > 12", ["oneStepIneq"]],
  ["x/2 >= 4", ["oneStepIneq"]],
  // two step
  ["2x + 3 = 11", ["twoStepEq"]],
  ["3x - 4 = 14", ["twoStepEq"]],
  ["x/3 + 2 = 5", ["twoStepEq"]],
  ["7 = 2x - 5", ["twoStepEq"]],
  ["-4x + 1 = 9", ["twoStepEq"]],
  ["2x + 3 < 11", ["twoStepIneq"]],
  ["-3x - 4 >= 8", ["twoStepIneq"]],
  ["x/2 - 1 > 3", ["twoStepIneq"]],
  // fractions and decimals
  ["2/3x = 8", ["oneStepRational", "oneStepRational"]],
  ["x + 1/2 = 3/4", ["oneStepRational", "oneStepRational"]],
  ["x - 0.5 = 2.3", ["oneStepRational"]],
  ["4x = 10", ["oneStepRational"]],
  ["3/4x + 2 = 11", ["fracEq", "fracEq"]],
  ["-3/4x + 1 >= 7", ["fracIneq", "fracIneq"]],
  ["x/3 + 1/2 = 5", ["clearFractions", "clearFractions"]],
  ["1/2x + 1/3 = 5/6", ["clearFractions", "clearFractions"]],
  ["2 1/2x + 1 = 6", ["clearFractions", "clearFractions"]],
  ["3x = 1/2", ["clearFractions", "clearFractions"]],
  ["2/3x < 8", ["clearFractions", "clearFractions"]],
  ["(x + 3)/2 = 5", ["clearFractions"]],
  ["(x + 3)/2 = (x - 1)/3", ["clearFractions"]],
  ["3x + 12 = 7", ["nonIntEq"]],
  ["3x + 12 < 7", ["nonIntIneq"]],
  ["0.2x + 1.5 = 3.1", ["decPct"]],
  ["25% of x = 10", ["decPct"]],
  ["x/4 = 3/2", ["proportion"]],
  ["3/x = 6/8", ["proportion"]],
  // absolute value
  ["|x| = 5", ["absEq"]],
  ["|x - 3| = 7", ["absEq"]],
  ["|2x + 1| = 9", ["absEq"]],
  ["|x| < 4", ["absIneq"]],
  ["|x + 2| >= 5", ["absIneq"]],
  // powers and quadratics
  ["x^2 = 49", ["roots"]],
  ["x^3 = 27", ["roots"]],
  ["x^2 - 9 = 0", ["roots"]],
  ["2x^2 = 50", ["roots"]],
  ["x^2 + 5x + 6 = 0", ["quadFactor"]],
  ["x^2 - x - 12 = 0", ["quadFactor"]],
  // (a leading number: both methods are offered, slip and slide first)
  ["2x^2 + 7x + 3 = 0", ["quadSlip", "quadAus"]],
  // an x in every term: the common factor comes out first
  ["4x^3 + 14x^2 + 12x = 0", ["quadSlip", "quadAus"]],
  ["x^3 + 5x^2 + 6x = 0", ["quadFactor"]],
  // factoring only (no "= 0")
  ["x^2 + 5x + 6", ["factorExpr"]],
  ["2x^2 + 7x + 3", ["factorExpr", "factorExpr"]],
  ["4x^2 + 14x + 12", ["factorExpr", "factorExpr"]],
  ["2x^3 + 7x^2 + 6x", ["factorExpr", "factorExpr"]],
  // expressions
  ["3x + 2x + 4", ["exprCombine"]],
  ["4x - 7 + 2x + 1", ["exprCombine"]],
  // parentheses
  ["-(x + 4) = 9", ["distNeg"]],
  ["-(2x - 3) = 7", ["distNeg"]],
  ["2(x + 3) = 14", ["parenEq"]],
  ["2(x + 3) < 14", ["parenIneq"]],
  ["-3(x - 2) >= 12", ["parenIneq"]],
  ["3(x - 2) + 4 = 10", ["multiWithParen"]],
  ["3x + 6 = 3(x + 2)", ["multiWithParen"]],
  ["3(x + 2) = 2(x - 1)", ["multiWithParen"]],
  ["2(x + 1) + 3x = 4(x - 2)", ["multiWithParen"]],
  ["2(x + 1) + 3 > x - 4", ["multiIneq"]],
  // several terms, variables on both sides
  ["2x + 3x = 20", ["multiNoParen"]],
  ["4x + 2 - x = 11", ["multiNoParen"]],
  ["3x + 2 = x + 10", ["multiNoParen"]],
  ["2x + 3x - 4 = x + 12", ["multiNoParen"]],
  ["5x - 3 = 2x + 9", ["bothSides"]],
  ["2x + 3 = 2x + 5", ["bothSidesSpecial"]],
  ["3x + 2 < x + 10", ["bothSidesIneq"]],
  ["5x - 3 >= 2x + 9", ["bothSidesIneq"]],
  // compound inequalities
  ["-3 < x + 2 < 5", ["compoundIneq"]],
  ["2x + 1 < 3 or x - 4 > 2", ["compoundIneq"]],
  // systems
  ["x + y = 10, x - y = 2", ["elimination"]],
  ["2x + 3y = 12, x - y = 1", ["elimination"]],
  // literal equations (one option per letter that can be solved for)
  ["ax + b = c", ["literal", "literal", "literal"]],
  ["A = lw", ["literal", "literal"]],
];

// Typed problems that get a "not supported" message today instead of a skill.
const NOT_SUPPORTED = ["y = 2x + 1, 3x + y = 11", "x = y - 3, 2x + 3y = 9", "hello", "x + = 5"];

describe("typed-problem routing", () => {
  for (const [typed, skills] of ROUTES) {
    it(`${typed}  ->  ${skills.join(" | ")}`, () => {
      // (an expression, with no "=" or inequality symbol, is read by the
      // router itself rather than by the equation parser; so is an equation
      // with a power above 2, whose common factor the router takes out)
      if (/[=<>]/.test(typed) && !/\^[3-9]/.test(typed)) expect(parseInput(typed).ok).toBe(true);
      const routed = routeInput(typed);
      expect(routed.ok, routed.ok ? "" : routed.error).toBe(true);
      if (!routed.ok) return;
      expect(routed.options.map((o) => o.skill.id)).toEqual(skills);
      // (what the student is shown has questions to answer)
      for (const o of routed.options) expect(o.instance.steps.length).toBeGreaterThan(0);
    });
  }

  for (const typed of NOT_SUPPORTED) {
    it(`${typed}  ->  a message, not a crash`, () => {
      const routed = routeInput(typed);
      expect(routed.ok).toBe(false);
      if (!routed.ok) expect(routed.error.length).toBeGreaterThan(0);
    });
  }
});
