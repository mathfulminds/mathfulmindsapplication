"use client";

// Graphing Points: plot every point the problem asks for, then Check.
// Problems come four ways (a list, a table, a story, inputs and outputs);
// see docs/graphing-points-design.md.

import { useEffect, useState } from "react";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import {
  type GraphProblem,
  type Pt,
  generateGraphingProblem,
  hintSteps,
  missing,
  num,
  pairTex,
  samePoint,
  whyIntro,
  whyPoint,
} from "@/lib/graph/graphingPoints";

// Text with math between $ signs.
function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split("$").map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ whiteSpace: "nowrap" }}>
            <InlineMath math={part} />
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

export default function GraphingPointsPage() {
  const [problem, setProblem] = useState<GraphProblem | null>(null);
  const [round, setRound] = useState(0); // a fresh graph for each problem
  const [points, setPoints] = useState<PlacedPoint[]>([]);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const [hintFor, setHintFor] = useState<Pt | null>(null);
  // Hints open up after the first Check with a mistake, and a hint stays on
  // screen while points are moved - until its point is right.
  const [hintsOpen, setHintsOpen] = useState(false);
  const [showWhy, setShowWhy] = useState(false);

  function reset() {
    setPoints([]);
    setChecked(null);
    setHintFor(null);
    setHintsOpen(false);
    setShowWhy(false);
    setRound((r) => r + 1);
  }
  function next() {
    setProblem((p) => generateGraphingProblem(p?.kind));
    reset();
  }
  // made in the browser only, so the page and the server agree
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so made after the page loads
    setProblem(generateGraphingProblem());
  }, []);

  if (!problem) return <div style={{ minHeight: 600 }} />;
  const p = problem;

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

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Graphing points</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 24 }}>Plot every point on the graph, then press Check.</p>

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
            <PointGraph key={round} xAxis={p.xAxis} yAxis={p.yAxis} points={points} onChange={change} maxPoints={p.points.length} />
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
                    <InlineMath math={pairTex(q) + (i < p.points.length - 1 ? "," : "")} />
                  </span>
                ))}
              </div>
            )}
            {p.kind === "io" && (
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
                        {h.length === 1 ? <InlineMath math={h} /> : h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.points.map((q, i) => (
                    <tr key={i}>
                      <td style={cell}>
                        <InlineMath math={num(q.x)} />
                      </td>
                      <td style={cell}>{p.table!.showY ? <InlineMath math={num(q.y)} /> : "?"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Check, Hint, Why? */}
          <div className="gp-act">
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
                      Hint for <Mixed text={p.story ? p.story.xWord(hintFor.x) : `$${pairTex(hintFor)}$`} />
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
            {checked === "right" && (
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
                        <b>
                          <InlineMath math={pairTex(q)} />
                        </b>{" "}
                        <Mixed text={whyPoint(p, q)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {checked === "right" ? (
                <button onClick={next} style={{ ...btn, border: 0, fontWeight: 700, background: "var(--blue)", color: "#fff" }}>
                  New problem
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
          </div>
        </div>
      </div>
    </div>
  );
}
