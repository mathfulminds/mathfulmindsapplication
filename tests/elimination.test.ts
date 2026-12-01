// Phase 4: in elimination, an equation that would be multiplied by 1 gets no
// scaling questions at all - no "What should you multiply Equation 1 by?"
// with the answer 1, and no "What is 1 · 4x?". When neither equation needs
// scaling, the questions go straight to adding or subtracting.
import { describe, expect, it } from "vitest";
import { generateEliminationInstance } from "@/lib/skills/systemsElimination";
import { routeInput } from "@/lib/input/routeEquation";
import type { SolverInstance } from "@/lib/skills/types";
import { withSeed } from "./helpers";

const RUNS = 500;
const SCOPES = [undefined, "direct", "scaleOne", "scaleBoth"] as const;

// what is wrong with a problem's scaling questions (nothing, when it is right)
function scalingProblems(instance: SolverInstance): string[] {
  const out: string[] = [];
  const ids = instance.steps.map((s) => s.stepId);
  for (const step of instance.steps) {
    if (!/^multiply_eq\d_/.test(step.stepId)) continue;
    const correct = step.choices.find((c) => c.isCorrect)?.text ?? "";
    if (/_choose$/.test(step.stepId) && correct.replace(/\$/g, "").trim() === "1") out.push(`${step.stepId}: asks what to multiply by, and the answer is 1`);
    if (/\$1 \\cdot /.test(step.prompt)) out.push(`${step.stepId}: asks "${step.prompt}"`);
  }
  // each equation that is scaled gets all four questions, in order
  for (const eq of [1, 2]) {
    const mine = ids.filter((id) => id.startsWith(`multiply_eq${eq}_`));
    if (mine.length && mine.join() !== ["choose", "xterm", "yterm", "rhs"].map((k) => `multiply_eq${eq}_${k}`).join()) out.push(`Equation ${eq}: scaling questions are ${mine.join(", ")}`);
  }
  // with no scaling at all, adding or subtracting comes right after choosing the variable
  if (!ids.some((id) => id.startsWith("multiply_eq")) && ids[ids.indexOf("choose_variable") + 1] !== "add_or_subtract") out.push("no scaling, but adding or subtracting does not come next");
  return out;
}

describe("elimination: no multiply-by-1 questions", () => {
  for (const scope of SCOPES) {
    it(`generated problems (${scope ?? "any kind"}): ${RUNS} seeded runs`, () => {
      const found = new Set<string>();
      const scaled = { neither: 0, one: 0, both: 0 };
      for (let seed = 1; seed <= RUNS; seed++) {
        const instance = withSeed(seed, () => generateEliminationInstance(scope));
        for (const p of scalingProblems(instance)) found.add(`seed ${seed}: ${p}`);
        const n = [1, 2].filter((eq) => instance.steps.some((s) => s.stepId === `multiply_eq${eq}_choose`)).length;
        scaled[n === 0 ? "neither" : n === 1 ? "one" : "both"]++;
      }
      expect([...found].slice(0, 5)).toEqual([]);
      // every kind of problem still comes up where it should
      if (scope === "direct") expect(scaled).toEqual({ neither: RUNS, one: 0, both: 0 });
      if (scope === "scaleOne") expect(scaled).toEqual({ neither: 0, one: RUNS, both: 0 });
      if (scope === "scaleBoth") expect(scaled).toEqual({ neither: 0, one: 0, both: RUNS });
    });
  }

  it("typed systems", () => {
    // neither scaled; only Equation 2; only Equation 1; both
    const typed: [string, number][] = [
      ["2x + 3y = 12, 4x - 3y = 6", 0],
      ["x + y = 5, 2x + 3y = 12", 1],
      ["3x + 2y = 16, x + y = 6", 1],
      ["2x + 3y = 12, 3x + 2y = 13", 2],
    ];
    for (const [text, equationsScaled] of typed) {
      const routed = routeInput(text);
      expect(routed.ok, text).toBe(true);
      if (!routed.ok) continue;
      const instance = routed.options[0].instance;
      expect(scalingProblems(instance), text).toEqual([]);
      const n = [1, 2].filter((eq) => instance.steps.some((s) => s.stepId === `multiply_eq${eq}_choose`)).length;
      expect(n, text).toBe(equationsScaled);
    }
  });
});
