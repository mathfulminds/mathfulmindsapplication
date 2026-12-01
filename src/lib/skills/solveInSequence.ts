// A product set equal to 0 splits into two equations - "2x + 1 = 0 or
// x + 3 = 0". This solves them one under the other, each written on its own
// lines the whole way down:
//
//   2x + 1 = 0
//      ...        <- the first equation, solved to its answer
//   x = -1/2
//   x + 3 = 0
//      ...        <- then the second
//   x = -3
//
// (Not side by side: a student working on paper writes one line at a time.)
// Each equation is worked with the same steps as a typed equation of that
// shape (linearGeneral's planner), so it reads the same as everywhere else.

import type { GridRow, PairedGridRow, RowUpdate, SolverInstance, SolverStep } from "./types";
import { BLANK } from "./isolateVariableCore";
import { planLinearEquation } from "./linearGeneral";
import { parseInput } from "@/lib/input/parseEquation";

export interface LinearPart {
  a: number; // a·x + b = 0, a ≥ 1
  b: number;
}

const COLUMNS = 9;
const $ = (t: string) => `$${t}$`;
const partTex = (p: LinearPart, x: string) => `${p.a === 1 ? "" : p.a}${x} ${p.b < 0 ? "-" : "+"} ${Math.abs(p.b)} = 0`;

// The steps for one equation, or null when the planner can't take it.
function planPart(p: LinearPart, x: string): SolverInstance | null {
  if (p.a < 1 || p.b === 0) return null;
  let parsed: ReturnType<typeof parseInput>;
  try {
    parsed = parseInput(partTex(p, x));
  } catch {
    return null;
  }
  if (!parsed.ok || parsed.equations.length !== 1) return null;
  const eq = parsed.equations[0];
  try {
    return planLinearEquation(eq.left, eq.right, x)?.instance ?? null;
  } catch {
    return null;
  }
}

// `lead`: the first line of the problem and the steps so far; its last step
// is the one that splits the product into the two equations. Returns null
// when either equation can't be planned (the caller then keeps its own way of
// solving them).
export function solveInSequence(lead: { initialRow: GridRow; steps: SolverStep[] }, parts: [LinearPart, LinearPart], x: string): SolverInstance | null {
  if (!lead.steps.length) return null;
  const plans = parts.map((p) => planPart(p, x));
  if (plans.some((p) => !p)) return null;

  // every line is the same width (the lead's lines are 9 cells wide, with the
  // "=" in the third), and each equation gets its own set of lines
  const wide = (row: GridRow | PairedGridRow): GridRow | PairedGridRow => {
    const r = row as GridRow;
    if (!Array.isArray(r.cells) || r.cells.length >= COLUMNS) return row;
    return { ...r, cells: [...r.cells, ...Array(COLUMNS - r.cells.length).fill(BLANK)] };
  };
  const slotFor = (i: number, slotId: string) => `eq${i + 1}_${slotId === "__initial__" ? "line" : slotId}`;
  const renamed = (i: number, us: RowUpdate[] | undefined) => us?.map((u) => ({ slotId: slotFor(i, u.slotId), row: wide(u.row) }));

  const steps = [...lead.steps];
  // the splitting step writes the first equation on its own line (in place of
  // the two written side by side)
  const split = steps[steps.length - 1];
  steps[steps.length - 1] = {
    ...split,
    rowUpdates: [...split.rowUpdates.filter((u) => u.slotId !== "split"), { slotId: slotFor(0, "__initial__"), row: wide(plans[0]!.initialRow) }],
  };

  plans.forEach((plan, i) => {
    plan!.steps.forEach((st, k) => {
      const onShow = renamed(i, st.rowUpdatesOnShow) ?? [];
      // the second equation's own line appears as its first question is asked
      if (i === 1 && k === 0) onShow.unshift({ slotId: slotFor(1, "__initial__"), row: wide(plan!.initialRow) });
      steps.push({
        ...st,
        stepId: i === 0 ? st.stepId : `${st.stepId}_2`,
        rowUpdates: renamed(i, st.rowUpdates) ?? [],
        ...(onShow.length ? { rowUpdatesOnShow: onShow } : {}),
        ...(k === 0 ? { prompt: `${i === 0 ? "Start with the first equation" : "Now the second equation"}, ${$(partTex(parts[i], x))}. ${st.prompt}` } : {}),
      });
    });
  });

  return { initialRow: lead.initialRow, steps, eqColumnIndex: 2, columnCount: COLUMNS };
}
