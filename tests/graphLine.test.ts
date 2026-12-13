import { describe, expect, it } from "vitest";
import { lineSteps, randomFlatOrVertical, randomSlopeIntercept, randomSolveForY, slopeInterceptTex, standardTex, tapCheck, tapTarget, type LineProblem } from "@/lib/lines/graphLine";

const all = (): LineProblem[] => [randomSlopeIntercept(), randomFlatOrVertical(), randomSolveForY()];

describe("graphing lines", () => {
  it("every question has one right answer and two different wrong ones", () => {
    for (let i = 0; i < 500; i++)
      for (const prob of all())
        for (const st of lineSteps(prob)) {
          if (st.kind !== "choice") continue;
          expect(st.wrong).toHaveLength(2);
          expect(st.wrong).not.toContain(st.right);
          for (const t of [st.prompt, st.right, st.why, ...st.wrong]) expect(t).not.toMatch(/NaN|undefined\}|Infinity/);
        }
  });
  it("every tap lands on the grid", () => {
    for (let i = 0; i < 500; i++)
      for (const prob of all())
        for (const st of lineSteps(prob)) {
          if (st.kind !== "tap") continue;
          const at = tapTarget(prob, st.target);
          if (at) {
            expect(Math.abs(at.x)).toBeLessThanOrEqual(10);
            expect(Math.abs(at.y)).toBeLessThanOrEqual(10);
            expect(tapCheck(prob, st.target, at).ok).toBe(true);
          }
        }
  });
  it("solving for y gives the line's m and b", () => {
    for (let i = 0; i < 500; i++) {
      const prob = randomSolveForY();
      if (prob.kind !== "slope" || !prob.start) throw new Error("not a solve-for-y problem");
      const { A, B, C } = prob.start;
      expect(-A / B).toBeCloseTo(prob.p / prob.q);
      expect(C / B).toBeCloseTo(prob.b);
      const steps = lineSteps(prob);
      const last = steps.filter((s) => s.kind === "choice" && s.line).pop();
      expect(last && last.kind === "choice" && last.line).toBe(slopeInterceptTex(prob.p, prob.q, prob.b));
    }
  });
  it("writes equations the usual way", () => {
    expect(slopeInterceptTex(2, 3, -4)).toBe("y = \\frac{2}{3}x - 4");
    expect(slopeInterceptTex(-1, 1, 0)).toBe("y = -x");
    expect(slopeInterceptTex(1, 1, 5, { m: true })).toBe("y = \\textcolor{#2e6fa3}{x} + 5");
    expect(standardTex({ A: 2, B: -1, C: 6 })).toBe("2x - y = 6");
  });
});

describe("solve for y first", () => {
  it("never has a factor every number shares", () => {
    const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
    for (let i = 0; i < 500; i++) {
      const prob = randomSolveForY();
      if (prob.kind === "slope" && prob.start) expect(g(g(prob.start.A, prob.start.B), prob.start.C)).toBe(1);
    }
  });
});

describe("the work that gets y alone", () => {
  it("ends in the line's y = mx + b", async () => {
    const { solveWork } = await import("@/lib/lines/graphLine");
    for (let i = 0; i < 300; i++) {
      const prob = randomSolveForY();
      if (prob.kind !== "slope" || !prob.start) continue;
      const rows = solveWork({ ...prob, start: prob.start });
      const last = rows[rows.length - 1];
      expect(last.kind).toBe("answer");
      expect(last.cells.map((c) => c.tex).join(" ")).toBe(slopeInterceptTex(prob.p, prob.q, prob.b));
      for (const r of rows) for (const c of r.cells) expect(c.tex).not.toMatch(/NaN|\f/);
      // every piece of the work shows with a question, in order
      const stages = lineSteps(prob).filter((s) => s.kind === "choice" && s.workStage).length;
      expect(Math.max(...rows.flatMap((r) => r.cells.map((c) => c.stage)))).toBe(stages);
    }
  });
});
