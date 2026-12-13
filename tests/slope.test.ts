import { describe, expect, it } from "vitest";
import { buildSlopeInstance, randomPoints, randomStory, randomTable } from "@/lib/skills/slope";
import { questions, randomSlopeGraph, riseOf, runOf, slopeGraph, whyLines } from "@/lib/slope/slopeGraph";
import type { SolverInstance } from "@/lib/skills/types";

function checkSteps(inst: SolverInstance) {
  for (const st of inst.steps) {
    expect(st.choices.filter((c) => c.isCorrect)).toHaveLength(1);
    expect(st.choices.length).toBeGreaterThanOrEqual(3);
    const texts = st.choices.map((c) => c.text.replace(/\s+/g, ""));
    expect(new Set(texts).size).toBe(texts.length);
    for (const t of [st.prompt, st.explanationOnCorrect, ...st.choices.map((c) => c.text)]) expect(t).not.toMatch(/NaN|Infinity|undefined\}/);
  }
}
const lastRow = (inst: SolverInstance) => {
  const u = inst.steps[inst.steps.length - 1].rowUpdates[0].row as { cells: string[] };
  return u.cells[u.cells.length - 1];
};

describe("slope with the formula", () => {
  it("two points: every step has one right answer and two different wrong ones", () => {
    for (let i = 0; i < 400; i++) checkSteps(buildSlopeInstance({ kind: "points", ...randomPoints() }));
  });
  it("tables and word problems too", () => {
    for (let i = 0; i < 300; i++) {
      checkSteps(buildSlopeInstance({ kind: "table", rows: randomTable() }));
      checkSteps(buildSlopeInstance({ kind: "story", ...randomStory() }));
    }
  });
  it("writes the slope simplified, with the sign in front", () => {
    expect(lastRow(buildSlopeInstance({ kind: "points", p1: { x: 2, y: 5 }, p2: { x: 6, y: -3 } }))).toBe("-2");
    expect(lastRow(buildSlopeInstance({ kind: "points", p1: { x: 0, y: 0 }, p2: { x: -4, y: 3 } }))).toBe("-\\dfrac{3}{4}");
    expect(lastRow(buildSlopeInstance({ kind: "points", p1: { x: 1, y: 2 }, p2: { x: 7, y: 6 } }))).toBe("\\dfrac{2}{3}");
  });
  it("zero and undefined slopes", () => {
    expect(lastRow(buildSlopeInstance({ kind: "points", p1: { x: 1, y: 4 }, p2: { x: 5, y: 4 } }))).toBe("0");
    expect(lastRow(buildSlopeInstance({ kind: "points", p1: { x: 3, y: 1 }, p2: { x: 3, y: 6 } }))).toBe("\\text{undefined}");
  });
  it("keeps parentheses on a negative number being subtracted", () => {
    const inst = buildSlopeInstance({ kind: "points", p1: { x: -1, y: -3 }, p2: { x: 4, y: 5 } });
    const sub = inst.steps.find((s) => s.stepId === "bottom_numbers")!;
    expect((sub.rowUpdates[0].row as { cells: string[] }).cells[3]).toBe("\\dfrac{\\textcolor{#2e6fa3}{5 - (-3)}}{\\textcolor{#e2574c}{4 - (-1)}}");
  });
  it("word problems end with units", () => {
    for (let i = 0; i < 50; i++) expect(lastRow(buildSlopeInstance({ kind: "story", ...randomStory() }))).toMatch(/\\text\{\w+ per \w+\}/);
  });
});

describe("slope from a graph", () => {
  it("starts from the left point (the lower one on a vertical line), on the grid", () => {
    for (let i = 0; i < 500; i++) {
      const p = randomSlopeGraph();
      expect(runOf(p)).toBeGreaterThanOrEqual(0);
      if (runOf(p) === 0) expect(riseOf(p)).toBeGreaterThan(0);
      for (const q of [p.a, p.b]) for (const v of [q.x, q.y]) expect(Math.abs(v)).toBeLessThanOrEqual(8);
      for (const q of questions(p)) {
        expect(q.wrong).toHaveLength(2);
        expect(q.wrong).not.toContain(q.right);
      }
      expect(whyLines(p)).toHaveLength(4);
    }
    expect(slopeGraph({ x: 4, y: 1 }, { x: -2, y: 3 }).a).toEqual({ x: -2, y: 3 });
    expect(slopeGraph({ x: 1, y: 5 }, { x: 1, y: -2 }).a).toEqual({ x: 1, y: -2 });
  });
});
