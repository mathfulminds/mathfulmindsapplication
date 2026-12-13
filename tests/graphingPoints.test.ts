// Graphing Points: every problem the app makes fits its grid, and its text
// follows the wording rules.
import { describe, expect, it } from "vitest";
import { KINDS, TEMPLATES, storyFrom, generateGraphingProblem, hintSteps, whyIntro, whyPoint, type GraphProblem } from "@/lib/graph/graphingPoints";
import { MAX_VALUES } from "@/lib/graph/scale";

const RUNS = 3000;
const onStep = (v: number, s: number) => Math.abs(v / s - Math.round(v / s)) < 1e-9;
const prose = (t: string) => t.replace(/\$[^$]*\$/g, " § ");

function texts(p: GraphProblem) {
  return [p.prompt, whyIntro(p) ?? "", ...p.points.flatMap((q) => [...hintSteps(p, q), whyPoint(p, q)])];
}

describe("graphing points", () => {
  const problems = Array.from({ length: RUNS }, (_, i) => generateGraphingProblem(KINDS[i % 4]));

  it("makes all four kinds", () => {
    expect(new Set(problems.map((p) => p.kind)).size).toBe(4);
  });

  it("puts quarters on a -5 to 5 grid", () => {
    const quarters = problems.filter((p) => !p.story && p.xAxis.step === 0.25);
    expect(quarters.length).toBeGreaterThan(0);
    for (const p of quarters) expect([p.xAxis.min, p.xAxis.max, p.yAxis.min, p.yAxis.max]).toEqual([-5, 5, -5, 5]);
  });

  it("puts every point on a grid corner, with room to spare", () => {
    for (const p of problems) {
      for (const a of [p.xAxis, p.yAxis]) {
        // quarters go on a -5 to 5 grid (41 lines); everything else fits in MAX_VALUES
        expect(Math.round((a.max - a.min) / a.step) + 1).toBeLessThanOrEqual(a.step === 0.25 ? 41 : MAX_VALUES);
        expect(a.min).toBeLessThanOrEqual(0);
        expect(a.max).toBeGreaterThanOrEqual(0);
      }
      for (const q of p.points) {
        expect(onStep(q.x, p.xAxis.step) && onStep(q.y, p.yAxis.step)).toBe(true);
        expect(q.x).toBeGreaterThanOrEqual(p.xAxis.min);
        expect(q.x).toBeLessThan(p.xAxis.max);
        expect(q.y).toBeGreaterThanOrEqual(p.yAxis.min);
        expect(q.y).toBeLessThan(p.yAxis.max);
      }
    }
  });

  it("never asks for the same point twice", () => {
    for (const p of problems) {
      const keys = p.points.map((q) => `${q.x},${q.y}`);
      expect(new Set(keys).size).toBe(keys.length);
      expect(p.points.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("can tell every story", () => {
    for (const t of TEMPLATES) {
      // every number in the story fits a grid
      for (const r of t.rates) expect(storyFrom({ ...t, rates: [r] }), `${t.text(String(r), "s", "xs")}`).not.toBeNull();
      const p = storyFrom(t);
      for (const q of p!.points) expect(q.y).toBeGreaterThanOrEqual(0);
      for (const line of texts(p!)) expect(prose(line)).not.toMatch(/\bwe\b|×|·|\d/i);
    }
  });

  it("makes all three domain and range forms, and sets matched in order never repeat a number", () => {
    const d = problems.filter((q) => q.kind === "domain");
    expect(new Set(d.map((q) => q.domain!.form)).size).toBe(3);
    for (const p of d.filter((q) => q.domain!.form === "sets")) {
      expect(new Set(p.points.map((q) => q.x)).size).toBe(p.points.length);
      expect(new Set(p.points.map((q) => q.y)).size).toBe(p.points.length);
    }
  });

  it("writes numbers that aren't whole as decimals, mixed numbers or fractions, the same way everywhere", () => {
    const styled = problems.filter((q) => q.points.some((pt) => !Number.isInteger(pt.x) || !Number.isInteger(pt.y)));
    expect(new Set(styled.map((q) => q.style))).toEqual(new Set(["decimal", "mixed", "improper"]));
    for (const p of problems) {
      const words = texts(p).join(" ");
      if (p.style === "decimal" || !p.style) expect(words).not.toMatch(/\\frac/);
      else if (styled.includes(p)) {
        expect(words).toMatch(/\\frac/);
        expect(words).not.toMatch(/\d\.\d/);
      }
      if (p.xAxis.step !== 1 || p.yAxis.step !== 1) expect(whyPoint(p, p.points[0])).toMatch(/Each box/);
    }
  });

  it("keeps stories in the first quadrant with axis titles", () => {
    for (const p of problems.filter((q) => q.kind === "story")) {
      expect(p.xAxis.min).toBe(0);
      expect(p.yAxis.min).toBe(0);
      expect(p.xAxis.title && p.yAxis.title).toBeTruthy();
    }
  });

  it("follows the wording rules", () => {
    for (const p of problems) {
      for (const t of texts(p)) {
        expect(t.split("$").length % 2).toBe(1); // math is closed
        const words = prose(t);
        expect(words).not.toMatch(/\bwe\b|×|·|\d/i); // numbers are math, multiplication is \cdot
      }
    }
  });
});
