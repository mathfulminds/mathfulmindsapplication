// "Solve your own problem": typed points and tables become a graph.
import { describe, expect, it } from "vitest";
import { parseNumber, parsePointList, pointsProblem } from "@/lib/input/parsePoints";
import { routeInput } from "@/lib/input/routeEquation";

describe("typed points", () => {
  it("reads numbers the way students type them", () => {
    expect(parseNumber("3")).toBe(3);
    expect(parseNumber("-2")).toBe(-2);
    expect(parseNumber("−2")).toBe(-2);
    expect(parseNumber("1.5")).toBe(1.5);
    expect(parseNumber(".5")).toBe(0.5);
    expect(parseNumber("1/2")).toBe(0.5);
    expect(parseNumber("\\frac{3}{4}")).toBe(0.75);
    expect(parseNumber("-\\frac{1}{4}")).toBe(-0.25);
    expect(parseNumber("1 1/2")).toBe(1.5);
    expect(parseNumber("-2 3/4")).toBe(-2.75);
    expect(parseNumber("−1 1/4")).toBe(-1.25);
    expect(parseNumber("1\\frac{1}{2}")).toBe(1.5);
    expect(parseNumber("-1\\frac{1}{2}")).toBe(-1.5);
    expect(parseNumber("-6\\,\\frac12")).toBe(-6.5);
    expect(parseNumber("\\frac34")).toBe(0.75);
    expect(parseNumber("x")).toBeNull();
    expect(parseNumber("")).toBeNull();
  });

  it("reads a list of points from the math field, in the student's order", () => {
    for (const latex of ["(3,-2),(0,4),(-5,1)", "\\left(3,-2\\right),\\left(0,4\\right),\\left(-5,1\\right)", "(3, -2), (0, 4), (-5, 1)"]) {
      const r = parsePointList(latex);
      expect(r?.ok).toBe(true);
      if (r?.ok) {
        expect(r.problem.points).toEqual([{ x: 3, y: -2 }, { x: 0, y: 4 }, { x: -5, y: 1 }]);
        expect(r.problem.xAxis).toMatchObject({ min: -10, max: 10, step: 1 });
      }
    }
  });

  it("leaves equations and systems alone", () => {
    expect(parsePointList("2x+3=7")).toBeNull();
    expect(parsePointList("(x+1)=5")).toBeNull();
    expect(parsePointList("3(x-2)=12")).toBeNull();
    expect(parsePointList("x+y=5,x-y=1")).toBeNull();
    expect(routeInput("2(x+3)=10").ok).toBe(true);
  });

  it("explains points it can't graph", () => {
    expect(parsePointList("(3),(1,2)")).toMatchObject({ ok: false });
    expect(parsePointList("(a,2)")).toMatchObject({ ok: false });
    expect(parsePointList("(1,2),(1,2)")).toMatchObject({ ok: false, error: expect.stringContaining("twice") });
    expect(parsePointList("(1/3,1)")).toMatchObject({ ok: false, error: expect.stringContaining("can't all fit") });
    expect(parsePointList("(3,1000),(1,1)")).toMatchObject({ ok: false });
  });

  it("scales the grid to the points", () => {
    const story = pointsProblem([{ x: 1, y: 75 }, { x: 2, y: 150 }, { x: 3, y: 225 }], "table");
    expect(story.ok && story.problem.yAxis).toMatchObject({ min: 0, step: 25 });
    const halves = pointsProblem([{ x: 1.5, y: -2 }, { x: 0, y: 4.5 }], "list");
    expect(halves.ok && halves.problem.xAxis).toMatchObject({ min: -5, max: 5, step: 0.5 });
    const io = pointsProblem([{ x: 2, y: 7 }], "io");
    expect(io.ok && io.problem.io).toBe(true);
  });
});
