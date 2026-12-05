// Two equations (or inequalities) that come out of one line - "2x + 1 = 0 or
// x + 3 = 0", "x - 3 = 7 or x - 3 = -7", "-3 < x + 2 and x + 2 < 5" - solved
// one under the other, each written on its own lines the whole way down:
//
//   2x + 1 = 0
//      ...        <- the first one, solved to its answer
//   x = -1/2
//   x + 3 = 0
//      ...        <- then the second
//   x = -3
//
// (Not side by side: a student working on paper writes one line at a time.)
// Each one is worked with the same steps as a typed problem of that shape
// (linearGeneral's planner), so it reads the same as everywhere else.

import type { GridRow, PairedGridRow, RowUpdate, SolverInstance, SolverStep } from "./types";
import { BLANK } from "./isolateVariableCore";
import type { ComparisonSymbol } from "./inequalityCore";
import { planLinearEquation } from "./linearGeneral";
import { parseInput } from "@/lib/input/parseEquation";

export interface StackPart {
  a: number; // a·x + b  sym  rhs
  b: number;
  sym: ComparisonSymbol | "=";
  rhs: number;
  // written the other way around: "rhs  sym  a·x + b"
  varRight?: boolean;
}

export interface StackInput {
  x: string;
  initialRow: GridRow;
  // the steps before the two appear; the last one writes them side by side on
  // `startSlot` (that line isn't drawn here - the first one's own line is)
  leadSteps: SolverStep[];
  startSlot: string;
  parts: [StackPart, StackPart];
  noun: "equation" | "inequality";
  // after both are solved: questions about the two together (the graph),
  // asked under a line that states both answers with `join` between them
  // (the "and"/"or" cell)
  closing?: { steps: SolverStep[]; join: string };
}

const COLUMNS = 9;
const $ = (t: string) => `$${t}$`;
const TYPED: Record<string, string> = { "=": "=", "<": "<", ">": ">", "\\leq": "<=", "\\geq": ">=" };
const expr = (p: StackPart, x: string) => `${p.a === 1 ? "" : p.a === -1 ? "-" : p.a}${x}${p.b === 0 ? "" : ` ${p.b < 0 ? "-" : "+"} ${Math.abs(p.b)}`}`;
const sided = (p: StackPart, x: string, sym: string) => (p.varRight ? `${p.rhs} ${sym} ${expr(p, x)}` : `${expr(p, x)} ${sym} ${p.rhs}`);
const partTyped = (p: StackPart, x: string) => sided(p, x, TYPED[p.sym]);
const partTex = (p: StackPart, x: string) => sided(p, x, p.sym);

// what a step may carry and still be moved onto its own set of lines
const PLAIN_STEP = new Set(["stepId", "rowUpdates", "rowUpdatesOnShow", "prompt", "choices", "explanationOnCorrect"]);

// The steps for one of the two, or null when the planner can't take it.
function planPart(p: StackPart, x: string): SolverInstance | null {
  if (!TYPED[p.sym] || p.a === 0) return null;
  try {
    const parsed = parseInput(partTyped(p, x));
    if (!parsed.ok || parsed.equations.length !== 1) return null;
    const eq = parsed.equations[0];
    const plan = planLinearEquation(eq.left, eq.right, x, p.sym === "=" ? null : p.sym);
    if (!plan) return null;
    const inst = plan.instance;
    // (steps that draw arrows or marks point at lines by name: left as they are)
    if (inst.steps.some((st) => Object.keys(st).some((k) => !PLAIN_STEP.has(k)))) return null;
    return inst;
  } catch {
    return null;
  }
}

// The column the "=" (or inequality symbol) is in on a line.
const signColumn = (row: GridRow): number => row.cells.findIndex((c) => /^\\mkern1mu.*\\mkern1mu$/.test(c ?? "") || c === "=" || /^(<|>|\\leq|\\geq)$/.test(c ?? ""));

// Returns null when it can't be done this way (the caller then solves them
// side by side, as before).
export function solveInSequence(input: StackInput): SolverInstance | null {
  const { x, initialRow, leadSteps, startSlot, parts, noun, closing } = input;
  // "x = 9" (or "x < 4") on its own is already an answer: nothing to solve
  const solved = parts.map((p) => p.a === 1 && p.b === 0 && !p.varRight);
  const plans = parts.map((p, i) => (solved[i] ? null : planPart(p, x)));
  if (plans.some((p, i) => !p && !solved[i])) return null;

  // Every line has its sign in one column. A planner line needs two columns
  // before its sign ("2x", "+ 1"), so the sign goes in the third column or
  // later: the planner's lines are moved right to the problem's own sign
  // column when that is further over, and the problem's own lines are moved
  // right when theirs is nearer the start ("-3 < x + 2 < 5", "0 = x² + 5x + 6").
  const leadRows = [initialRow, ...leadSteps.flatMap((st) => st.rowUpdates.map((u) => u.row as GridRow))].filter((r) => Array.isArray(r.cells) && r.cells.length === COLUMNS);
  const leadAnchor = leadRows.map(signColumn).find((c) => c >= 0);
  if (leadAnchor === undefined) return null;
  const anchor = Math.max(2, leadAnchor);
  let fits = true;
  // a line moved n columns to the right (its column lists move with it)
  const shifted = (row: GridRow | PairedGridRow, n: number): GridRow | PairedGridRow => {
    const r = row as GridRow;
    if (!Array.isArray(r.cells)) return row;
    let cells = [...Array(n).fill(BLANK), ...r.cells];
    // (only empty columns may fall off the end)
    if (cells.slice(COLUMNS).some((c) => c !== BLANK && c !== "")) fits = false;
    cells = cells.slice(0, COLUMNS);
    const moved = (cols: number[] | undefined) => cols?.map((c) => c + n);
    return {
      ...r,
      cells: [...cells, ...Array(COLUMNS - cells.length).fill(BLANK)],
      ...(r.spanNext ? { spanNext: moved(r.spanNext) } : {}),
      ...(r.noWidthCols ? { noWidthCols: moved(r.noWidthCols) } : {}),
      ...(r.successCols ? { successCols: moved(r.successCols) } : {}),
      ...(r.liftCols ? { liftCols: moved(r.liftCols) } : {}),
      ...(r.boxCols ? { boxCols: r.boxCols.map((g) => g.map((c) => c + n)) } : {}),
    };
  };
  const placed = (row: GridRow | PairedGridRow) => shifted(row, anchor - 2);
  const leadShift = anchor - leadAnchor;
  // A "SPILL:" cell (a sign and number drawn from the start of the sign
  // column, "-3 < x + 2 ≤ 5") is only drawn that way in the sign column.
  // Anywhere else it is written as an ordinary sign with its number in the
  // empty column after it.
  const unspill = (row: GridRow | PairedGridRow): GridRow | PairedGridRow => {
    const r = row as GridRow;
    if (!Array.isArray(r.cells)) return row;
    const i = r.cells.findIndex((c) => (c ?? "").startsWith("SPILL:"));
    if (i < 0 || i === anchor) return row;
    const after = r.cells[i + 1];
    if (i + 1 >= COLUMNS || (after !== undefined && after !== BLANK && after !== "")) return row;
    const [sym, rest = ""] = r.cells[i].slice("SPILL:".length).split("\u0005");
    const cells = [...r.cells];
    cells[i] = `\\mkern1mu${sym}\\mkern1mu`;
    cells[i + 1] = rest;
    return { ...r, cells };
  };
  const lead = (row: GridRow | PairedGridRow) => unspill(leadShift ? shifted(row, leadShift) : row);
  // (a lead step that draws arrows or marks names columns: those can't be moved)
  if (leadShift && leadSteps.some((st) => Object.keys(st).some((k) => !PLAIN_STEP.has(k) && k !== "sideList"))) return null;
  const slotFor = (i: number, slotId: string) => `part${i + 1}_${slotId === "__initial__" ? "line" : slotId}`;
  const renamed = (i: number, us: RowUpdate[] | undefined) => us?.map((u) => ({ slotId: slotFor(i, u.slotId), row: placed(u.row) }));
  // the line each one starts from (one that is already solved - "x = 9" - is boxed as it is written)
  const firstLine = (i: number): RowUpdate => ({
    slotId: slotFor(i, "__initial__"),
    row: solved[i] ? placed({ cells: [x, BLANK, parts[i].sym, BLANK, `${parts[i].rhs}`], highlight: "success" }) : placed(plans[i]!.initialRow),
  });

  const steps: SolverStep[] = leadSteps.map((st) => ({
    ...st,
    // (the side-by-side line itself isn't drawn here, so it stays as it is)
    rowUpdates: st.rowUpdates.map((u) => (u.slotId === startSlot ? u : { ...u, row: lead(u.row) })),
    ...(st.rowUpdatesOnShow ? { rowUpdatesOnShow: st.rowUpdatesOnShow.map((u) => ({ ...u, row: lead(u.row) })) } : {}),
  }));
  // the step that splits the line in two writes the first one on its own line
  // (in place of the two side by side)
  let firstShown = false;
  if (steps.length) {
    const split = steps[steps.length - 1];
    steps[steps.length - 1] = { ...split, rowUpdates: [...split.rowUpdates.filter((u) => u.slotId !== startSlot), firstLine(0)] };
    firstShown = true;
  }
  // (a part that's already solved has no question of its own to write its
  // line: the next question that comes up writes it)
  const pending: RowUpdate[] = [];
  parts.forEach((p, i) => {
    if (i > 0 || !firstShown) pending.push(firstLine(i));
    const own = solved[i] ? [] : plans[i]!.steps.filter((st) => !(noun === "inequality" && closing && st.stepId === "graph_solution"));
    own.forEach((st, k) => {
      const onShow = [...pending.splice(0), ...(renamed(i, st.rowUpdatesOnShow) ?? [])];
      steps.push({
        ...st,
        stepId: i === 0 ? st.stepId : `${st.stepId}_2`,
        rowUpdates: renamed(i, st.rowUpdates) ?? [],
        ...(onShow.length ? { rowUpdatesOnShow: onShow } : {}),
        ...(k === 0 ? { prompt: `${i === 0 ? "Start with the first" : "Now the second"} ${noun}, ${$(partTex(p, x))}. ${st.prompt}` } : {}),
      });
    });
  });
  // "x > -5 and x < 3": each answer as its own line ended up ("x", sign,
  // number), written one after the other from the sign column
  const bothAnswers = ((): GridRow | null => {
    if (!closing || anchor + 5 >= COLUMNS) return null;
    const cells: string[] = Array(COLUMNS).fill(BLANK);
    for (let i = 0; i < 2; i++) {
      const last = plans[i]?.steps.flatMap((st) => st.rowUpdates).map((u) => u.row as GridRow).filter((r) => r.highlight === "success" && Array.isArray(r.cells)).pop();
      if (!last) return null;
      const sign = signColumn(last);
      const shown = last.cells.filter((c, k) => k !== sign && c !== BLANK && c !== "");
      // (variable first, then the number: "x > -5")
      if (sign < 0 || shown.length !== 2 || last.cells.indexOf(shown[0]) > sign) return null;
      const at = i === 0 ? anchor - 2 : anchor + 3;
      cells[at] = shown[0];
      cells[i === 0 ? anchor : anchor + 4] = last.cells[sign];
      // (in braces, so a negative number keeps its sign tight: "-5", not "- 5")
      cells[i === 0 ? anchor + 1 : anchor + 5] = `{${shown[1]}}`;
    }
    cells[anchor + 2] = closing.join;
    return { cells, highlight: "success" };
  })();
  (closing?.steps ?? []).forEach((st, k) => {
    const onShow = [...pending.splice(0), ...(k === 0 && bothAnswers ? [{ slotId: "both_answers", row: bothAnswers }] : []), ...(st.rowUpdatesOnShow ?? [])];
    steps.push({ ...st, ...(onShow.length ? { rowUpdatesOnShow: onShow } : {}) });
  });
  // (nothing left to ask after an already-solved part: its line goes with the last answer)
  if (pending.length && steps.length) {
    const last = steps[steps.length - 1];
    steps[steps.length - 1] = { ...last, rowUpdates: [...last.rowUpdates, ...pending.splice(0)] };
  }
  if (!fits || !steps.length) return null;
  return { initialRow: lead(initialRow) as GridRow, steps, eqColumnIndex: anchor, columnCount: COLUMNS };
}
