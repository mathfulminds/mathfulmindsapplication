"use client";

// One Graphing Points problem: the graph on the left, the problem, Check,
// Hint and Why? on the right (the problem on top on a phone). Used by the
// practice page and by "Solve your own problem". Give it a new key for each
// new problem so it starts fresh.

import { useState } from "react";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import MappingDiagram from "@/components/graph/MappingDiagram";
import { numText } from "@/lib/graph/scale";
import { parseNumber } from "@/lib/input/parsePoints";
import {
  type GraphProblem,
  type Pt,
  hintSteps,
  missing,
  numOf,
  pairOf,
  styleAt,
  boxNote,
  domainOf,
  rangeOf,
  samePoint,
  setOf,
  tableHint,
  whyIntro,
  whyPoint,
} from "@/lib/graph/graphingPoints";

// Math in a line of text. Fractions are full size (not the tiny in-line
// kind), and the math sits in its own box so a tall fraction makes its line
// taller instead of running into the lines above and below.
function Tex({ math }: { math: string }) {
  if (!/\\frac/.test(math)) return <InlineMath math={math} />;
  return (
    <span style={{ display: "inline-block", verticalAlign: "middle", lineHeight: 1.2, margin: "3px 1px", whiteSpace: "nowrap" }}>
      <InlineMath math={math.replace(/\\frac/g, "\\dfrac")} />
    </span>
  );
}

// Text with math between $ signs.
function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split("$").map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ whiteSpace: "nowrap" }}>
            <Tex math={part} />
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

const cell = { border: "1px solid var(--line)", padding: "4px 14px", textAlign: "center" as const };
const btn = { padding: "10px 16px", borderRadius: 10, fontSize: 14, cursor: "pointer" };
const goldBox = { border: "1px solid var(--gold)", background: "#fdf6e3", borderRadius: 10, padding: "10px 12px", fontSize: 14, lineHeight: 1.55 };

export default function GraphingActivity({ problem: p, onNew, newLabel = "New problem" }: { problem: GraphProblem; onNew?: () => void; newLabel?: string }) {
  const [round, setRound] = useState(0); // Start over: a fresh graph
  const [points, setPoints] = useState<PlacedPoint[]>([]);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const [hintFor, setHintFor] = useState<Pt | null>(null);
  // Hints open up after the first Check with a mistake, and a hint stays on
  // screen while points are moved - until its point is right.
  const [hintsOpen, setHintsOpen] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  // A word problem's table is filled in first, then graphed.
  const fillTable = !!p.story && !!p.table && !p.table.showY;
  const [ys, setYs] = useState<string[]>(() => p.points.map(() => ""));
  const [marks, setMarks] = useState<(null | "right" | "wrong")[]>(() => p.points.map(() => null));
  const [tableDone, setTableDone] = useState(!fillTable);
  const [tableHintRow, setTableHintRow] = useState<number | null>(null);
  // A relation: after the points, write its domain and range.
  const needSets = p.domain?.form === "relation";
  const [sets, setSets] = useState({ domain: "", range: "" });
  const [setsMarks, setSetsMarks] = useState<{ domain: null | boolean; range: null | boolean }>({ domain: null, range: null });
  const setsDone = !needSets || (setsMarks.domain === true && setsMarks.range === true);

  function checkTable() {
    const m = p.points.map((q, i) => {
      const v = parseNumber(ys[i]);
      return v !== null && Math.abs(v - q.y) < 1e-6 ? ("right" as const) : ("wrong" as const);
    });
    setMarks(m);
    if (m.every((x) => x === "right")) {
      setTableDone(true);
      setTableHintRow(null);
    } else if (tableHintRow !== null && m[tableHintRow] === "right") setTableHintRow(null);
  }

  // "{-3, 1, 4}" or "1, 4, -3": the same numbers, any order
  function checkSets() {
    const read = (t: string) => {
      const parts = t.replace(/[{}]/g, "").split(",").map((x) => x.trim()).filter(Boolean);
      const vs = parts.map((x) => parseNumber(x));
      return vs.some((v) => v === null) ? null : setOf(vs as number[]);
    };
    const same = (a: number[] | null, b: number[]) => !!a && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
    setSetsMarks({ domain: same(read(sets.domain), domainOf(p)), range: same(read(sets.range), rangeOf(p)) });
  }

  function reset() {
    setPoints([]);
    setChecked(null);
    setHintFor(null);
    setHintsOpen(false);
    setShowWhy(false);
    setRound((r) => r + 1);
  }

  function change(nextPoints: PlacedPoint[]) {
    setPoints(nextPoints);
    setChecked(null);
  }
  // order doesn't matter: each placed point is matched to an answer it equals
  function check() {
    const left = [...p.points];
    const marked = points.map((q) => {
      const k = left.findIndex((a) => samePoint(a, q));
      if (k >= 0) left.splice(k, 1);
      return { ...q, status: (k >= 0 ? "right" : "wrong") as PlacedPoint["status"] };
    });
    setPoints(marked);
    const allRight = marked.every((q) => q.status === "right");
    setChecked(allRight ? "right" : "wrong");
    if (allRight) setHintFor(null);
    else {
      setHintsOpen(true);
      if (hintFor && marked.some((q) => q.status === "right" && samePoint(q, hintFor))) setHintFor(null);
    }
  }
  function showHint() {
    setHintFor(missing(p, points.filter((q) => q.status === "right"))[0] ?? null);
  }

  const allPlaced = points.length === p.points.length;
  const canCheck = allPlaced && checked !== "right";
  const promptLines = p.prompt.split("\n");

  // Before graphing a word problem: fill in the table, Check, Hint.
  const tableFilled = ys.every((y) => y.trim());
  const tableWrong = marks.some((m) => m === "wrong");
  const tablePhase = (
    <>
      <div style={{ fontSize: 14, color: "var(--ink-soft)", marginBottom: 12 }}>Fill in the table first, then plot the points.</div>
      {tableWrong && <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 8 }}>Not quite. Fix the red boxes and check again.</div>}
      {tableWrong && (
        <div style={{ marginBottom: 12 }}>
          {tableHintRow === null ? (
            <button
              onClick={() => setTableHintRow(marks.findIndex((m) => m === "wrong"))}
              style={{ ...btn, padding: "7px 14px", border: "1px solid var(--gold)", background: "#fdf6e3", fontWeight: 700 }}
            >
              Hint
            </button>
          ) : (
            <div style={goldBox}>
              <Mixed text={tableHint(p, p.points[tableHintRow])} />
            </div>
          )}
        </div>
      )}
      <button
        onClick={checkTable}
        disabled={!tableFilled}
        style={{
          ...btn,
          border: 0,
          fontWeight: 700,
          background: tableFilled ? "var(--green)" : "var(--line)",
          color: tableFilled ? "#fff" : "var(--ink-soft)",
          cursor: tableFilled ? "pointer" : "default",
        }}
      >
        Check
      </button>
    </>
  );

  return (
    <div>
      <style>{`
        .gp-wrap { container-type: inline-size; }
        .gp-card {
          display: grid; grid-template-columns: minmax(0, 72fr) minmax(0, 28fr);
          grid-template-areas: "graph prob" "graph act"; grid-template-rows: auto 1fr;
          border: 1px solid var(--line); border-radius: 16px; background: var(--card);
        }
        .gp-graph { grid-area: graph; padding: 20px 16px 16px 12px; min-width: 0; }
        .gp-prob { grid-area: prob; border-left: 1px solid var(--line); padding: 24px 22px 8px; }
        .gp-act { grid-area: act; border-left: 1px solid var(--line); padding: 8px 22px 24px; }
        @container (max-width: 819px) {
          .gp-card { grid-template-columns: minmax(0, 1fr); grid-template-areas: "prob" "graph" "act"; grid-template-rows: auto; }
          .gp-prob { border-left: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; }
          .gp-act { border-left: 0; border-top: 1px solid var(--line); padding: 14px 16px; }
          .gp-graph { padding: 12px 6px 10px 2px; }
        }
      `}</style>
      <div className="gp-wrap">
        <div className="gp-card">
          <div className="gp-graph">
            {/* a grid that doesn't count by 1 says so before anything is plotted */}
            {boxNote(p) && (
              <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: "var(--ink)", marginBottom: 6 }}>
                <Mixed text={boxNote(p)!} />
              </div>
            )}
            <PointGraph
              key={round}
              xAxis={p.xAxis}
              yAxis={p.yAxis}
              points={points}
              onChange={change}
              maxPoints={p.points.length}
              disabled={!tableDone}
              formatNum={(v) => numText(v, styleAt(p, v))}
            />
          </div>

          {/* the problem */}
          <div className="gp-prob">
            <div style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 12 }}>
              <Mixed text={promptLines[0]} />
            </div>
            {p.kind === "list" && (
              <div style={{ fontSize: 17, lineHeight: 1.8, marginBottom: 6 }}>
                {p.points.map((q, i) => (
                  <span key={i} style={{ whiteSpace: "nowrap", marginRight: 12 }}>
                    <Tex math={pairOf(p, q) + (i < p.points.length - 1 ? "," : "")} />
                  </span>
                ))}
              </div>
            )}
            {p.domain?.form === "map" && (
              <div style={{ marginBottom: 6 }}>
                <MappingDiagram points={p.points} style={p.style} />
              </div>
            )}
            {/* a relation: it can wrap between points */}
            {p.domain?.form === "relation" && (
              <div style={{ fontSize: 17, lineHeight: 1.8, marginBottom: 6 }}>
                {p.points.map((q, i) => (
                  <span key={i} style={{ whiteSpace: "nowrap", marginRight: 6 }}>
                    <Tex math={(i === 0 ? "\\{" : "") + pairOf(p, q) + (i < p.points.length - 1 ? "," : "\\}")} />
                  </span>
                ))}
              </div>
            )}
            {(p.kind === "io" || p.domain?.form === "sets") && (
              <div style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 6 }}>
                {promptLines.slice(1).map((t, i) => (
                  <div key={i}>
                    <Mixed text={t} />
                  </div>
                ))}
              </div>
            )}
            {p.table && (
              <table style={{ borderCollapse: "collapse", fontSize: 14, marginBottom: 6 }}>
                <thead>
                  <tr>
                    {[p.table.xHead, p.table.yHead].map((h, i) => (
                      <th key={i} style={{ ...cell, fontWeight: 700 }}>
                        {h.length === 1 ? <Tex math={h} /> : h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.points.map((q, i) => (
                    <tr key={i}>
                      <td style={cell}>
                        <Tex math={numOf(p, q.x)} />
                      </td>
                      <td style={{ ...cell, ...(fillTable && !tableDone ? { padding: 0 } : {}) }}>
                        {p.table!.showY ? (
                          <Tex math={numOf(p, q.y)} />
                        ) : tableDone ? (
                          <span style={{ color: "var(--green)" }}>
                            <Tex math={numOf(p, q.y)} />
                          </span>
                        ) : (
                          <input
                            value={ys[i]}
                            inputMode="decimal"
                            aria-label={`Row ${i + 1}, ${p.table!.yHead}`}
                            onChange={(e) => {
                              setYs(ys.map((y, k) => (k === i ? e.target.value : y)));
                              setMarks(marks.map((x, k) => (k === i ? null : x)));
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && tableFilled) checkTable();
                            }}
                            style={{
                              width: 80, padding: "4px 6px", textAlign: "center", fontSize: 14, color: "var(--ink)",
                              border: `2px solid ${marks[i] === "wrong" ? "var(--coral)" : marks[i] === "right" ? "var(--green)" : "transparent"}`,
                              background: marks[i] === "wrong" ? "#fdecea" : "#f4f7fb",
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Check, Hint, Why? */}
          <div className="gp-act">
            {!tableDone ? (
              tablePhase
            ) : (
            <>
            {fillTable && <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>The table is right. Now plot the points.</div>}
            <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 12 }}>
              {points.length} of {p.points.length} points placed
              {allPlaced && !checked ? ". Tap a point to pick it up." : ""}
            </div>
            {checked === "wrong" && (
              <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 8 }}>Not quite. Move the red points and check again.</div>
            )}
            {hintsOpen && checked !== "right" && (
              <div style={{ marginBottom: 12 }}>
                {!hintFor ? (
                  <button onClick={showHint} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--gold)", background: "#fdf6e3", fontWeight: 700 }}>
                    Hint
                  </button>
                ) : (
                  <div style={goldBox}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>
                      {/* a story's hint doesn't give the point away in its title */}
                      Hint for <Mixed text={p.story ? p.story.xWord(hintFor.x) : p.domain && p.domain.form !== "relation" ? `$x = ${numOf(p, hintFor.x)}$` : `$${pairOf(p, hintFor)}$`} />
                    </div>
                    {hintSteps(p, hintFor).map((t, i) => (
                      <div key={i}>
                        <b>Step {i + 1}:</b> <Mixed text={t} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {checked === "right" && !setsDone && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>The points are right. Now write the domain and range.</div>
                {(["domain", "range"] as const).map((k) => (
                  <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, fontSize: 15 }}>
                    <span style={{ width: 62 }}>{k === "domain" ? "Domain:" : "Range:"}</span>
                    <Tex math={"\\{"} />
                    <input
                      value={sets[k]}
                      aria-label={k === "domain" ? "Domain" : "Range"}
                      inputMode="decimal"
                      onChange={(e) => {
                        setSets({ ...sets, [k]: e.target.value });
                        setSetsMarks({ ...setsMarks, [k]: null });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && sets.domain.trim() && sets.range.trim()) checkSets();
                      }}
                      style={{
                        width: 130, padding: "5px 8px", fontSize: 14, color: "var(--ink)", borderRadius: 6,
                        border: `2px solid ${setsMarks[k] === false ? "var(--coral)" : setsMarks[k] === true ? "var(--green)" : "var(--line)"}`,
                        background: setsMarks[k] === false ? "#fdecea" : "var(--card)",
                      }}
                    />
                    <Tex math={"\\}"} />
                  </label>
                ))}
                <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 8 }}>Put commas between the numbers, and list each number once.</div>
                {(setsMarks.domain === false || setsMarks.range === false) && (
                  <div style={{ ...goldBox, marginBottom: 8 }}>
                    <Mixed text="Not quite. The domain is every $x$ in the relation, and the range is every $y$." />
                  </div>
                )}
                <button
                  onClick={checkSets}
                  disabled={!sets.domain.trim() || !sets.range.trim()}
                  style={{
                    ...btn, border: 0, fontWeight: 700,
                    background: sets.domain.trim() && sets.range.trim() ? "var(--green)" : "var(--line)",
                    color: sets.domain.trim() && sets.range.trim() ? "#fff" : "var(--ink-soft)",
                  }}
                >
                  Check
                </button>
              </div>
            )}
            {checked === "right" && setsDone && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>All right!</div>
                {!showWhy ? (
                  <button onClick={() => setShowWhy(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700 }}>
                    Why?
                  </button>
                ) : (
                  <div style={{ ...goldBox, border: "1px solid var(--line)", background: "var(--paper)" }}>
                    {whyIntro(p) && (
                      <div style={{ marginBottom: 8 }}>
                        <Mixed text={whyIntro(p)!} />
                      </div>
                    )}
                    {p.points.map((q, i) => (
                      <div key={i} style={{ marginBottom: i < p.points.length - 1 ? 8 : 0 }}>
                        <Mixed text={whyPoint(p, q)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {checked === "right" && !setsDone ? null : checked === "right" && onNew ? (
                <button onClick={onNew} style={{ ...btn, border: 0, fontWeight: 700, background: "var(--blue)", color: "#fff" }}>
                  {newLabel}
                </button>
              ) : (
                <button
                  onClick={check}
                  disabled={!canCheck}
                  style={{
                    ...btn,
                    border: 0,
                    fontWeight: 700,
                    background: canCheck ? "var(--green)" : "var(--line)",
                    color: canCheck ? "#fff" : "var(--ink-soft)",
                    cursor: canCheck ? "pointer" : "default",
                  }}
                >
                  Check
                </button>
              )}
              <button onClick={reset} style={{ ...btn, border: "1px solid var(--line)", background: "var(--card)" }}>
                Start over
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
