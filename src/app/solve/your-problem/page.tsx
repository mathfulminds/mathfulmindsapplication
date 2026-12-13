"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { InlineMath } from "react-katex";
import "katex/dist/katex.min.css";
import StepSolver from "@/components/solver/StepSolver";
import MathInput from "@/components/MathInput";
import type { MathInputHandle } from "@/components/MathInput";
import { routeInput } from "@/lib/input/routeEquation";
import type { RouteResult, SkillInfo } from "@/lib/input/routeEquation";
import { SKILL_GROUPS, exampleLatex } from "@/lib/input/skillExamples";
import type { SkillExample } from "@/lib/input/skillExamples";
import type { SolverInstance } from "@/lib/skills/types";
import GraphingActivity from "@/components/graph/GraphingActivity";
import { type GraphProblem, domainProblem, makeGraphingProblem, withLetters } from "@/lib/graph/graphingPoints";
import DomainMenu, { type DomainChoice } from "@/components/graph/DomainMenu";
import MathCell from "@/components/graph/MathCell";
import { numTex } from "@/lib/graph/scale";
import { parseNumber, parsePointList, pointsProblem } from "@/lib/input/parsePoints";
import { type SlopeProblem, buildSlopeInstance, randomPoints } from "@/lib/skills/slope";

// "Solve your own problem": a student types (or, later, photographs) any
// equation, inequality, or system, and it's routed to the matching skill's
// step-by-step solver - see src/lib/input/ for how parsing and routing work.

// An example loaded from a skill button. If the student solves it without
// changing anything, they get exactly that skill's generated problem; once
// they edit it, it's routed like any typed problem.
interface LoadedExample {
  latex: string; // as the math field stores it
  title: string;
  skill: SkillInfo;
  instance: SolverInstance;
}

// What to press on the keyboard, styled like a key cap.
function Key({ children }: { children: string }) {
  return (
    <kbd
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: 12.5,
        fontWeight: 600,
        color: "var(--ink)",
        background: "var(--paper)",
        border: "1px solid var(--line)",
        borderBottomWidth: 2,
        borderRadius: 6,
        padding: "1px 7px",
        margin: "0 2px",
      }}
    >
      {children}
    </kbd>
  );
}

// A small piece of rendered math inside a sentence.
function MathBit({ latex }: { latex: string }) {
  return (
    // A full-size fraction (not the tiny in-line one), with room above and
    // below so it never crowds the lines around it.
    <span style={{ color: "var(--ink)", fontSize: 15, display: "inline-block", verticalAlign: "middle", margin: "4px 2px", lineHeight: 1.2 }}>
      <InlineMath math={latex} />
    </span>
  );
}

// Points to graph, from the math field or the table.
interface Graphed {
  id: number;
  problem: GraphProblem;
  // Two points, or a table on one line, can also be a slope problem: the
  // student picks graphing them or finding the slope.
  slope: SlopeProblem | null;
  mode: "graph" | "slope";
}
const SLOPE_SKILL = { name: "Slope", href: "/solve/slope" };

// The slope problem a list of two points, or a table whose rows are all on
// one line, also is - whole numbers only, in the order typed.
function slopeFor(problem: GraphProblem): SlopeProblem | null {
  const pts = problem.points;
  if (pts.length < 2 || pts.some((q) => !Number.isInteger(q.x) || !Number.isInteger(q.y))) return null;
  if (problem.kind === "list") return pts.length === 2 ? { kind: "points", p1: pts[0], p2: pts[1] } : null;
  // (the formula is written with x and y)
  if (problem.kind !== "table" || (problem.vars && (problem.vars.x !== "x" || problem.vars.y !== "y"))) return null;
  const [a, b] = pts;
  const onLine = pts.every((q) => (q.y - a.y) * (b.x - a.x) === (b.y - a.y) * (q.x - a.x));
  if (!onLine || a.x === b.x) return null;
  return { kind: "table", rows: pts };
}
type TableKind = "table" | "io";
type Row = { x: string; y: string };
const emptyRows = (): Row[] => [{ x: "", y: "" }, { x: "", y: "" }, { x: "", y: "" }];
const GRAPH_SKILL = { name: "Graphing points", href: "/solve/graphing-points" };
// a number the way it's typed in the math field or the table
const typed = (v: number) => String(+v.toFixed(4));

interface Solved {
  id: number; // bumps on every solve, so StepSolver remounts fresh
  result: Extract<RouteResult, { ok: true }>;
}

export default function YourProblemPage() {
  const [latex, setLatex] = useState("");
  const [solved, setSolved] = useState<Solved | null>(null);
  const [optionIndex, setOptionIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [example, setExample] = useState<LoadedExample | null>(null);
  // Skill picker: closed, showing the three categories, or showing one
  // category's skills (by its label).
  const [picker, setPicker] = useState<"closed" | "categories" | string>("closed");
  const openGroup = SKILL_GROUPS.find((g) => g.label === picker) ?? null;
  const mathRef = useRef<MathInputHandle>(null);
  const latexRef = useRef("");
  const solveCount = useRef(0);
  const [graphed, setGraphed] = useState<Graphed | null>(null);
  // the table editor: closed, or open for x and y / input and output
  const [table, setTable] = useState<TableKind | null>(null);
  const [rows, setRows] = useState<Row[]>(emptyRows);
  const [tableError, setTableError] = useState<string | null>(null);
  const [letters, setLetters] = useState({ x: "x", y: "y" }); // the table's two letters
  const [graphPicker, setGraphPicker] = useState(false);

  function showGraph(problem: GraphProblem, mode: Graphed["mode"] = "graph") {
    solveCount.current += 1;
    const slope = slopeFor(problem);
    setGraphed({ id: solveCount.current, problem, slope, mode: slope ? mode : "graph" });
    setSolved(null);
  }
  // A slope example from the Graphing picker: two points in the math field,
  // and their slope, step by step.
  function showSlopeExample() {
    const { p1, p2 } = randomPoints();
    const text = `(${p1.x},${p1.y}),(${p2.x},${p2.y})`;
    latexRef.current = mathRef.current?.setValue(text) ?? text;
    setLatex(latexRef.current);
    setExample(null);
    setTable(null);
    setError(null);
    const pts = parsePointList(latexRef.current);
    if (pts?.ok) showGraph(pts.problem, "slope");
  }
  function graphTable() {
    if (!table) return;
    if (table === "table") {
      if (!/^[a-zA-Z]$/.test(letters.x) || !/^[a-zA-Z]$/.test(letters.y)) {
        setTableError("Each column needs one letter, like x or t.");
        setGraphed(null);
        return;
      }
      if (letters.x === letters.y) {
        setTableError("The two columns need different letters.");
        setGraphed(null);
        return;
      }
    }
    const filled = rows.filter((r) => r.x.trim() || r.y.trim());
    const points = [];
    for (const r of filled) {
      const n = rows.indexOf(r) + 1;
      const x = parseNumber(r.x);
      const y = parseNumber(r.y);
      if (x === null || y === null) {
        setTableError(`Row ${n} needs a number in both boxes, like 3, −2, 1.5, 1/2 or 1 1/2.`);
        setGraphed(null);
        return;
      }
      points.push({ x, y });
    }
    const result = pointsProblem(points, table, filled.flatMap((r) => [r.x, r.y]));
    if (!result.ok) {
      setTableError(result.error);
      setGraphed(null);
      return;
    }
    setTableError(null);
    showGraph(
      table === "table"
        ? withLetters({ ...result.problem, table: { ...result.problem.table!, xHead: letters.x, yHead: letters.y } }, letters.x, letters.y)
        : result.problem
    );
  }
  // an example from the Graphing picker: points go in the math field, a
  // table or inputs and outputs go in the table
  function loadGraphExample(kind: "list" | TableKind) {
    const ex = makeGraphingProblem(kind);
    if (kind !== "list") {
      openTable(kind, ex);
      return;
    }
    const text = ex.points.map((q) => `(${typed(q.x)},${typed(q.y)})`).join(",");
    latexRef.current = mathRef.current?.setValue(text) ?? text;
    setLatex(latexRef.current);
    setExample(null);
    setTable(null);
    setError(null);
    mathRef.current?.focus();
  }
  // A word problem or a domain and range problem from the Graphing picker
  // goes straight to the graph.
  const [domainForm, setDomainForm] = useState<DomainChoice>("mixed");
  function showMadeProblem() {
    setTable(null);
    setError(null);
    showGraph(makeGraphingProblem("story"));
  }
  function showDomainProblem(form: DomainChoice) {
    setDomainForm(form);
    setTable(null);
    setError(null);
    showGraph(domainProblem(form === "mixed" ? undefined : form));
  }
  function openTable(kind: TableKind, example?: GraphProblem) {
    setTable(kind);
    setRows(example ? example.points.map((q) => ({ x: numTex(q.x, example.style), y: numTex(q.y, example.style) })) : emptyRows());
    setLetters(example?.vars ?? { x: "x", y: "y" });
    setTableError(null);
  }

  const isEmpty = (l: string) => l.replace(/\\placeholder\{[^}]*\}|\s|\\[,;: ]/g, "") === "";

  function solve(input: string) {
    if (isEmpty(input)) return;
    // points to graph: "(3, -2), (0, 4)"
    const pts = parsePointList(input);
    if (pts) {
      if (pts.ok) {
        showGraph(pts.problem);
        setError(null);
      } else {
        setGraphed(null);
        setSolved(null);
        setError(pts.error);
      }
      return;
    }
    const result: RouteResult =
      // (a fractions example is routed like a typed problem, so both of its
      // methods are offered)
      example && input === example.latex && example.skill.id !== "clearFractions"
        ? {
            ok: true,
            latex: input,
            options: [{ id: example.skill.id, label: example.skill.name, skill: example.skill, instance: example.instance }],
          }
        : routeInput(input);
    if (result.ok) {
      solveCount.current += 1;
      setGraphed(null);
      setSolved({ id: solveCount.current, result });
      setOptionIndex(0);
      setError(null);
    } else {
      setSolved(null);
      setGraphed(null);
      setError(result.error);
    }
  }

  function loadExample(ex: SkillExample) {
    const instance = ex.generate();
    const stored = mathRef.current?.setValue(exampleLatex(instance)) ?? exampleLatex(instance);
    latexRef.current = stored;
    setExample({ latex: stored, title: ex.title, skill: ex.skill, instance });
    setSolved(null);
    setError(null);
    mathRef.current?.focus();
  }

  // The skill button stays highlighted while its example is untouched.
  const activeExample = example && latex === example.latex ? example : null;

  const option = solved ? solved.result.options[Math.min(optionIndex, solved.result.options.length - 1)] : null;
  return (
    // One width for the whole page - the input card and the solving card
    // below it line up exactly, whichever skill the problem turns out to be.
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <style>{`
        .yp-skill:hover, .yp-category:hover { border-color: var(--group-color) !important; }
        .yp-category:hover { background: var(--paper) !important; }
        .yp-topic:hover { box-shadow: 0 0 0 3px rgba(46,111,163,0.15); }
        .yp-solve:hover:not(:disabled) { background: var(--blue-dark) !important; }
      `}</style>

      <div>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>
          Solve your own problem
        </h1>
        <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 24 }}>
          Type an equation, an inequality, a system of two equations, or points to graph. You&apos;ll work through
          it one step at a time, the same way as the practice skills.
        </p>

        {/* INPUT CARD */}
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--line)",
            borderTop: "3px solid var(--blue)",
            borderRadius: 14,
            padding: "20px 20px 18px",
            marginBottom: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: "var(--ink-soft)",
              }}
            >
              Your problem
            </span>
          </div>

          <MathInput
            ref={mathRef}
            ariaLabel="Your problem"
            onChange={(l) => {
              latexRef.current = l;
              setLatex(l);
              setError(null);
            }}
            onSubmit={() => solve(latexRef.current)}
          />

          {/* Error */}
          <div aria-live="polite">
            {error && (
              <div
                role="alert"
                style={{
                  marginTop: 14,
                  background: "rgba(226,87,76,0.07)",
                  border: "1px solid rgba(226,87,76,0.35)",
                  borderRadius: 10,
                  padding: "12px 14px",
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--ink)",
                }}
              >
                {error}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginTop: 16,
            }}
          >
            <div style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.5, flex: "1 1 320px" }}>
              <p style={{ margin: "0 0 8px" }}>
                Use <Key>/</Key> for a fraction. Example: for <MathBit latex={"\\dfrac{1}{2}"} />, type <Key>1/2</Key>
              </p>
              <p style={{ margin: "0 0 8px" }}>
                Use <Key>^</Key> for an exponent. Example: for <MathBit latex="x^2" />, type <Key>x^2</Key>
              </p>
              <p style={{ margin: "0 0 8px" }}>For a system, put a comma between the two equations. Press Enter to solve.</p>
              <p style={{ margin: 0 }}>
                To graph points, type them with commas between them: <Key>(3, -2), (0, 4)</Key>. Have a table instead?{" "}
                <button
                  type="button"
                  onClick={() => (table ? setTable(null) : openTable("table"))}
                  style={{ border: "none", background: "none", padding: 0, fontSize: 13.5, fontWeight: 700, color: "var(--blue)", cursor: "pointer" }}
                >
                  {table ? "Close the table" : "Enter a table"}
                </button>
              </p>
            </div>
            <button
              type="button"
              className="yp-solve"
              disabled={isEmpty(latex)}
              onClick={() => solve(latexRef.current)}
              style={{
                background: "var(--blue)",
                color: "#fff",
                border: "none",
                borderRadius: 999,
                padding: "12px 26px",
                fontSize: 15,
                fontWeight: 700,
                cursor: isEmpty(latex) ? "default" : "pointer",
                opacity: isEmpty(latex) ? 0.5 : 1,
                whiteSpace: "nowrap",
              }}
            >
              Solve it →
            </button>
          </div>

          {/* Table of points: x and y, or input and output */}
          {table && (
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                {(["table", "io"] as TableKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTable(k)}
                    style={{
                      border: "1px solid var(--line)", borderRadius: 999, padding: "6px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                      background: table === k ? "var(--blue)" : "var(--card)", color: table === k ? "#fff" : "var(--ink)",
                    }}
                  >
                    {k === "table" ? "Letters" : "Input and output"}
                  </button>
                ))}
              </div>
              <table style={{ borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr>
                    {table === "io"
                      ? ["Input", "Output"].map((h) => (
                          <th key={h} style={{ border: "1px solid var(--line)", padding: "4px 10px", fontWeight: 700 }}>
                            {h}
                          </th>
                        ))
                      : (["x", "y"] as const).map((c) => (
                          <th key={c} style={{ border: "1px solid var(--line)", padding: 0 }}>
                            {/* the column's letter: x and y, or any other letter */}
                            <input
                              value={letters[c]}
                              maxLength={1}
                              aria-label={c === "x" ? "Letter for the first column (across)" : "Letter for the second column (up)"}
                              onChange={(e) => {
                                setLetters({ ...letters, [c]: e.target.value.trim() });
                                setTableError(null);
                              }}
                              onFocus={(e) => e.target.select()}
                              style={{
                                width: 90, border: "none", padding: "4px 10px", textAlign: "center", background: "transparent", color: "var(--ink)",
                                fontFamily: "KaTeX_Math, Times New Roman, serif", fontStyle: "italic", fontSize: 18,
                              }}
                            />
                          </th>
                        ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      {(["x", "y"] as const).map((c) => (
                        <td key={c} style={{ border: "1px solid var(--line)", padding: 0 }}>
                          <MathCell
                            value={r[c]}
                            label={`Row ${i + 1}, ${table === "io" ? (c === "x" ? "input" : "output") : c}`}
                            onChange={(v) => {
                              setRows(rows.map((q, j) => (j === i ? { ...q, [c]: v } : q)));
                              setTableError(null);
                            }}
                            onEnter={graphTable}
                          />
                        </td>
                      ))}
                      <td style={{ paddingLeft: 6 }}>
                        {rows.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove row ${i + 1}`}
                            onClick={() => setRows(rows.filter((_, j) => j !== i))}
                            style={{ border: "none", background: "none", color: "var(--ink-soft)", fontSize: 16, cursor: "pointer" }}
                          >
                            ×
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* how to type a fraction or a mixed number in a box */}
              <div style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.6, marginTop: 10 }}>
                <p style={{ margin: "0 0 4px" }}>
                  Use <Key>/</Key> for a fraction. Example: for <MathBit latex={"\\dfrac{1}{2}"} />, type <Key>1/2</Key>
                </p>
                <p style={{ margin: 0 }}>
                  For a mixed number, put a space before the fraction. Example: for <MathBit latex={"-6\\dfrac{1}{2}"} />, type <Key>-6 1/2</Key>
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
                {rows.length < 20 && (
                  <button
                    type="button"
                    onClick={() => setRows([...rows, { x: "", y: "" }])}
                    style={{ border: "1px solid var(--line)", background: "var(--card)", borderRadius: 999, padding: "6px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
                  >
                    + Add a row
                  </button>
                )}
                <button
                  type="button"
                  className="yp-solve"
                  onClick={graphTable}
                  style={{ background: "var(--blue)", color: "#fff", border: "none", borderRadius: 999, padding: "10px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                >
                  Graph it →
                </button>
              </div>
              {tableError && (
                <div
                  role="alert"
                  style={{ marginTop: 12, background: "rgba(226,87,76,0.07)", border: "1px solid rgba(226,87,76,0.35)", borderRadius: 10, padding: "10px 14px", fontSize: 14, lineHeight: 1.55 }}
                >
                  {tableError}
                </div>
              )}
            </div>
          )}

          {/* Skill picker: topic -> category -> skill */}
          <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
            <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--ink-soft)" }}>
              Or start from a skill: pick one to load an example problem you can change before solving.
            </p>
            <button
              type="button"
              className="yp-topic"
              aria-expanded={picker !== "closed"}
              onClick={() => {
                setPicker(picker === "closed" ? "categories" : "closed");
                setGraphPicker(false);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                border: "1.5px solid var(--blue)",
                background: picker !== "closed" ? "var(--blue)" : "var(--card)",
                color: picker !== "closed" ? "#fff" : "var(--blue)",
                borderRadius: 999,
                padding: "8px 18px",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Equations / Inequalities
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  transition: "transform 0.15s ease",
                  transform: picker !== "closed" ? "rotate(180deg)" : "none",
                  fontSize: 11,
                }}
              >
                ▼
              </span>
            </button>

            <button
              type="button"
              className="yp-topic"
              aria-expanded={graphPicker}
              onClick={() => {
                setGraphPicker(!graphPicker);
                setPicker("closed");
              }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8, marginLeft: 8,
                border: "1.5px solid var(--blue)",
                background: graphPicker ? "var(--blue)" : "var(--card)",
                color: graphPicker ? "#fff" : "var(--blue)",
                borderRadius: 999, padding: "8px 18px", fontSize: 14, fontWeight: 700, cursor: "pointer",
              }}
            >
              Graphing
              <span aria-hidden="true" style={{ display: "inline-block", transition: "transform 0.15s ease", transform: graphPicker ? "rotate(180deg)" : "none", fontSize: 11 }}>
                ▼
              </span>
            </button>

            {graphPicker && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
                {(
                  [
                    ["Points", "list"],
                    ["Table", "table"],
                    ["Domain and Range", "domain"],
                    ["Word Problems", "story"],
                    ["Slope", "slope"],
                  ] as const
                ).map(([label, kind]) => {
                  const style = {
                    ["--group-color" as string]: "var(--ink-soft)",
                    border: "1px solid var(--line)", background: "var(--paper)", color: "var(--ink)",
                    borderRadius: 999, padding: "7px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                  };
                  // Domain and Range opens a menu of its kinds
                  if (kind === "domain")
                    return <DomainMenu key={label} label={label} className="yp-skill" buttonStyle={style} onPick={showDomainProblem} />;
                  return (
                    <button
                      key={label}
                      type="button"
                      className="yp-skill"
                      onClick={() => (kind === "story" ? showMadeProblem() : kind === "slope" ? showSlopeExample() : loadGraphExample(kind))}
                      style={style}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {picker === "categories" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 10,
                  marginTop: 14,
                }}
              >
                {SKILL_GROUPS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    className="yp-category"
                    onClick={() => setPicker(g.label)}
                    style={{
                      ["--group-color" as string]: g.color,
                      textAlign: "left",
                      background: "var(--card)",
                      border: "1px solid var(--line)",
                      borderTop: `3px solid ${g.color}`,
                      borderRadius: 12,
                      padding: "14px 16px",
                      cursor: "pointer",
                      color: "var(--ink)",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 999, background: g.color, flexShrink: 0 }} />
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16 }}>{g.label}</span>
                    </span>
                    <span style={{ display: "block", marginTop: 4, fontSize: 12.5, color: "var(--ink-soft)" }}>
                      {g.skills.length} skills
                    </span>
                  </button>
                ))}
              </div>
            )}

            {openGroup && (
              <div style={{ marginTop: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setPicker("categories")}
                    style={{
                      border: "none",
                      background: "none",
                      padding: 0,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "var(--blue)",
                      cursor: "pointer",
                    }}
                  >
                    ← Back
                  </button>
                  <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>
                    Equations / Inequalities ›{" "}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 7, height: 7, borderRadius: 999, background: openGroup.color }} />
                      <strong style={{ color: "var(--ink)" }}>{openGroup.label}</strong>
                    </span>
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {openGroup.skills.map((sk) => {
                    const active = activeExample?.skill.id === sk.skill.id;
                    return (
                      <button
                        key={sk.skill.id}
                        type="button"
                        className="yp-skill"
                        aria-pressed={active}
                        onClick={() => loadExample(sk)}
                        style={{
                          ["--group-color" as string]: openGroup.color,
                          border: `1px solid ${active ? openGroup.color : "var(--line)"}`,
                          background: active ? openGroup.color : "var(--paper)",
                          color: active ? "#fff" : "var(--ink)",
                          borderRadius: 999,
                          padding: "7px 14px",
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {sk.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* GRAPH */}
      {graphed && (
        <section>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
            {graphed.slope ? (
              <div role="radiogroup" aria-label="What to do" style={{ display: "flex", gap: 6 }}>
                {(
                  [
                    ["graph", graphed.problem.kind === "table" ? "Graph the table" : "Graph the points"],
                    ["slope", "Find the slope"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={graphed.mode === m}
                    onClick={() => setGraphed({ ...graphed, mode: m })}
                    style={{
                      border: "1px solid var(--line)", borderRadius: 999, padding: "6px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                      background: graphed.mode === m ? "var(--blue)" : "var(--card)",
                      color: graphed.mode === m ? "#fff" : "var(--ink)",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 14, color: "var(--ink-soft)" }}>
                Skill: <strong style={{ color: "var(--ink)" }}>{GRAPH_SKILL.name}</strong>
              </span>
            )}
            <Link
              href={graphed.mode === "slope" ? SLOPE_SKILL.href : GRAPH_SKILL.href}
              style={{ fontSize: 14, fontWeight: 700, color: "var(--blue)", textDecoration: "none" }}
            >
              Practice more like this →
            </Link>
          </div>
          {graphed.mode === "slope" && graphed.slope ? (
            <StepSolver
              key={`${graphed.id}-slope`}
              generate={() => buildSlopeInstance(graphed.slope!)}
              skillName={SLOPE_SKILL.name}
              finalButtonLabel="Start this problem over ↺"
            />
          ) : (
          <GraphingActivity
            key={graphed.id}
            problem={graphed.problem}
            onNew={
              graphed.problem.kind === "story"
                ? showMadeProblem
                : graphed.problem.kind === "domain"
                  ? () => showDomainProblem(domainForm)
                  : undefined
            }
            newLabel={graphed.problem.kind === "story" ? "Another word problem" : "Another domain and range problem"}
          />
          )}
        </section>
      )}

      {/* SOLVER */}
      {solved && option && (
        <section>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 14,
            }}
          >
            {solved.result.options.length > 1 ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "var(--ink-soft)",
                  }}
                >
                  {solved.result.options[0].skill.id === "literal" ? "Solve for:" : "Solve by:"}
                </span>
                <div role="radiogroup" aria-label="Method" style={{ display: "flex", gap: 6 }}>
                  {solved.result.options.map((o, i) => {
                    const active = o === option;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setOptionIndex(i)}
                        style={{
                          border: "1px solid var(--line)",
                          borderRadius: 999,
                          padding: "6px 16px",
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: "pointer",
                          background: active ? "var(--blue)" : "var(--card)",
                          color: active ? "#fff" : "var(--ink)",
                        }}
                      >
                        {o.skill.id === "literal" ? <InlineMath math={o.label} /> : o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <span style={{ fontSize: 14, color: "var(--ink-soft)" }}>
                Skill: <strong style={{ color: "var(--ink)" }}>{option.skill.name}</strong>
              </span>
            )}
            <Link
              href={option.skill.href}
              style={{ fontSize: 14, fontWeight: 700, color: "var(--blue)", textDecoration: "none" }}
            >
              Practice more like this →
            </Link>
          </div>

          <StepSolver
            key={`${solved.id}-${option.id}`}
            generate={() => option.instance}
            skillName={option.skill.name}
            finalButtonLabel="Start this problem over ↺"
          />
        </section>
      )}
    </div>
  );
}
