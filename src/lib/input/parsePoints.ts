// "Solve your own problem" for Graphing Points: points typed in the math
// field ("(3, -2), (0, 4)") or entered in the table (x and y, or input and
// output) become a graphing problem, in the order the student gave them.

import { type GraphProblem, type Pt, formsFor } from "@/lib/graph/graphingPoints";
import { type Axis, type NumStyle, fitAxis } from "@/lib/graph/scale";

export type PointsResult = { ok: true; problem: GraphProblem } | { ok: false; error: string };

const MAX_POINTS = 20;

// A mixed number: "1 1/2", "-2 3/4", or from the math field "1\frac{1}{2}"
const MIXED_TEXT = /^\s*([+\-−–]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)\s*$/;
const MIXED_TEX = /^([+-]?)(\d+)\\[dt]?frac\{(\d+)\}\{(\d+)\}$/;
const tidy = (raw: string) =>
  raw
    .replace(/\\(left|right|mleft|mright|displaystyle)/g, "")
    .replace(/\\[,;: !]|\s/g, "")
    .replace(/[−–]/g, "-")
    // the math box writes 1/2 as \frac12
    .replace(/\\([dt]?)frac(\d)(\d)/g, "\\$1frac{$2}{$3}");

// How a number was written: whole, decimal, fraction (1/2) or mixed (1 1/2).
export function numberForm(raw: string): "whole" | "decimal" | "fraction" | "mixed" {
  if (MIXED_TEXT.test(raw) || MIXED_TEX.test(tidy(raw))) return "mixed";
  if (/\/|\\[dt]?frac/.test(raw)) return "fraction";
  return /\./.test(raw) ? "decimal" : "whole";
}

// One number: 3, -2, 1.5, .5, 1/2, \frac{1}{2}, -\frac{3}{4}, 1 1/2, 1\frac{1}{2}
export function parseNumber(raw: string): number | null {
  const mixed = raw.match(MIXED_TEXT) ?? tidy(raw).match(MIXED_TEX);
  if (mixed) {
    const v = Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4]);
    if (!Number.isFinite(v)) return null;
    return mixed[1] && mixed[1] !== "+" ? -v : v;
  }
  const t = raw
    .replace(/\\(left|right|mleft|mright|displaystyle)/g, "")
    .replace(/\\[,;: !]|\s/g, "")
    .replace(/[−–]/g, "-")
    .replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
    .replace(/\\[dt]?frac(\d)(\d)/g, "$1/$2");
  const m = t.match(/^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:\/(\d+(?:\.\d*)?))?$/);
  if (!m) return null;
  const v = Number(m[2]) / (m[3] ? Number(m[3]) : 1);
  if (!Number.isFinite(v)) return null;
  return m[1] === "-" ? -v : v;
}

// Points typed in the math field. null when it isn't a list of points at
// all (so it goes on to the equation skills); an error when it looks like
// points but something is off.
export function parsePointList(latex: string): PointsResult | null {
  const t = latex
    .replace(/\\(left|right|mleft|mright|displaystyle)/g, "")
    .replace(/\\[,;: !]|\s|~/g, "")
    .replace(/\\lparen/g, "(")
    .replace(/\\rparen/g, ")");
  if (!/^\(/.test(t)) return null;
  const pairs = [...t.matchAll(/\(([^()]*)\)/g)];
  const rest = t.replace(/\(([^()]*)\)/g, "").replace(/[,;]|\\text\{and\}/g, "");
  if (!pairs.length || rest !== "") return null;
  const points: Pt[] = [];
  const raws: string[] = [];
  for (const [whole, inside] of pairs) {
    const parts = inside.split(/[,;]/);
    if (parts.length !== 2) return { ok: false, error: `Each point needs two numbers, like (3, −2). Check ${pretty(whole)}.` };
    const [x, y] = parts.map(parseNumber);
    if (x === null || y === null) return { ok: false, error: `Each point needs two numbers, like (3, −2). Check ${pretty(whole)}.` };
    points.push({ x, y });
    raws.push(...parts);
  }
  return pointsProblem(points, "list", raws);
}

const pretty = (s: string) => s.replace(/-/g, "−").replace(/,/g, ", ");
const fmt = (v: number) => String(+v.toFixed(4)).replace("-", "−");

// A graphing problem from the student's points, with a grid that fits them.
// The problem keeps the way its numbers were typed: mixed numbers, fractions
// (shown as improper fractions) or decimals.
const formOf = (raw: string): NumStyle | undefined => {
  const f = numberForm(raw);
  return f === "mixed" ? "mixed" : f === "fraction" ? "improper" : f === "decimal" ? "decimal" : undefined;
};
function styleOf(raws: string[]): NumStyle | undefined {
  const forms = raws.map(numberForm);
  if (forms.includes("mixed")) return "mixed";
  if (forms.includes("fraction")) return "improper";
  return undefined;
}

export function pointsProblem(points: Pt[], kind: "list" | "table" | "io", raws: string[] = []): PointsResult {
  if (points.length === 0) return { ok: false, error: "Add at least one point to graph." };
  if (points.length > MAX_POINTS) return { ok: false, error: `That's ${points.length} points. A graph here can show up to ${MAX_POINTS} at once.` };
  for (let i = 0; i < points.length; i++) {
    for (let j = 0; j < i; j++) {
      if (points[i].x === points[j].x && points[i].y === points[j].y) {
        return { ok: false, error: `The point (${fmt(points[i].x)}, ${fmt(points[i].y)}) is listed twice.` };
      }
    }
  }
  const axes = axesFor(points);
  if (!axes) {
    return {
      ok: false,
      error:
        "These points can't all fit on one graph here. Each axis counts by 1, 2, 5, 10, 25 and so on (or by halves or quarters) with up to 40 boxes, and every point has to sit on a grid corner.",
    };
  }
  const prompt = kind === "list" ? "Plot these points:" : kind === "table" ? "Plot the points from the table:" : "Plot each input and output as a point (input, output):";
  return {
    ok: true,
    problem: {
      kind,
      prompt,
      points,
      ...axes,
      table: kind === "list" ? undefined : { xHead: kind === "io" ? "Input" : "x", yHead: kind === "io" ? "Output" : "y", showY: true },
      io: kind === "io" || undefined,
      style: styleOf(raws),
      forms: raws.length ? formsFor(points.flatMap((q) => [q.x, q.y]), raws.map(formOf)) : undefined,
    },
  };
}

// The same grids as the practice problems when the points allow it (-10 to
// 10 by 1s, -5 to 5 by halves, -2.5 to 2.5 by quarters), then the bigger
// ones (-10 to 10 by halves, -5 to 5 by quarters); otherwise each axis is
// scaled to its own numbers, only the first quadrant when nothing is
// negative, with up to 40 boxes.
const TYPED_MAX_VALUES = 41;
const GRIDS: { step: number; reach: number; labelStep: number }[] = [
  { step: 1, reach: 10, labelStep: 2 },
  { step: 0.5, reach: 5, labelStep: 1 },
  { step: 0.25, reach: 2.5, labelStep: 1 },
  { step: 0.5, reach: 10, labelStep: 2 },
  { step: 0.25, reach: 5, labelStep: 1 },
];
function axesFor(points: Pt[]): { xAxis: Axis; yAxis: Axis } | null {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const all = [...xs, ...ys];
  for (const g of GRIDS) {
    // one box of room past the farthest point
    if (all.every((v) => Number.isInteger(v / g.step) && Math.abs(v) <= g.reach - g.step)) {
      const a: Axis = { min: -g.reach, max: g.reach, step: g.step, labelStep: g.labelStep };
      return { xAxis: a, yAxis: { ...a } };
    }
  }
  const firstQuadrant = all.every((v) => v >= 0);
  const xAxis = fitAxis(xs, { firstQuadrant, maxValues: TYPED_MAX_VALUES });
  const yAxis = fitAxis(ys, { firstQuadrant, maxValues: TYPED_MAX_VALUES });
  return xAxis && yAxis ? { xAxis, yAxis } : null;
}
