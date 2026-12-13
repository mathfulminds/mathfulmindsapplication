"use client";

// Graphing Points - part 1: the graph itself, tried on four sample problems.
// (Generated problems, hints and Why? come in part 2.)

import { useMemo, useState } from "react";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import { type Axis, fitAxis, standardAxis } from "@/lib/graph/scale";

type Sample = { name: string; prompt: string; points: { x: number; y: number }[]; xAxis: Axis; yAxis: Axis };

function sample(name: string, prompt: string, points: { x: number; y: number }[], story?: { x: string; y: string }): Sample {
  const xv = points.map((p) => p.x);
  const yv = points.map((p) => p.y);
  const xAxis = story ? fitAxis(xv, { firstQuadrant: true, title: story.x }) : standardAxis(xv);
  const yAxis = story ? fitAxis(yv, { firstQuadrant: true, title: story.y }) : standardAxis(yv);
  if (!xAxis || !yAxis) throw new Error(`${name}: points don't fit on one grid`);
  // a plain coordinate problem uses the same grid both ways
  return { name, prompt, points, xAxis, yAxis };
}

const SAMPLES: Sample[] = [
  sample("Coordinate plane", "Plot these points:", [{ x: 3, y: -2 }, { x: 0, y: 4 }, { x: -5, y: 1 }, { x: -6, y: -7 }]),
  sample(
    "Potions story",
    "Each potion gives 75 health points. Plot the health points for 1, 2, 3 and 4 potions.",
    [{ x: 1, y: 75 }, { x: 2, y: 150 }, { x: 3, y: 225 }, { x: 4, y: 300 }],
    { x: "potions", y: "health points" }
  ),
  sample("Halves", "Plot these points:", [{ x: 1.5, y: 2 }, { x: -2, y: -0.5 }, { x: 3, y: 2.5 }]),
  sample("Quarters", "Plot these points:", [{ x: 0.25, y: 1 }, { x: 1.75, y: 0.5 }, { x: 2.5, y: 2.25 }]),
  sample("Close together", "Plot these points:", [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 3, y: 2 }]),
];

const tex = (v: number) => String(+v.toFixed(4));
const pairTex = (p: { x: number; y: number }) => `(${tex(p.x)},\\ ${tex(p.y)})`;

// The hint (Leo's three steps), with the numbers of one point that isn't
// right yet. Math goes between $ signs. On a grid that doesn't count by 1s
// it also says how many lines that is ("3 lines of 25").
function hintSteps(p: { x: number; y: number }, xStep: number, yStep: number): string[] {
  const lines = (v: number, step: number) => (step === 1 ? "" : ` ($${tex(Math.abs(v) / step)}$ lines of $${tex(step)}$)`);
  const move = (letter: string, v: number, step: number, pos: string, neg: string, still: string) =>
    v === 0
      ? `$${letter}$ is $0$, so don't move ${still}.`
      : `$${letter}$ is $${tex(v)}$, which is ${v > 0 ? "positive" : "negative"}, so move ${v > 0 ? pos : neg} $${tex(Math.abs(v))}$${lines(v, step)}.`;
  return [
    "Start at the origin, $(0,\\ 0)$.",
    move("x", p.x, xStep, "right", "left", "left or right"),
    move("y", p.y, yStep, "up", "down", "up or down"),
  ];
}

// Text with math between $ signs.
function Mixed({ text }: { text: string }) {
  return <>{text.split("$").map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}><InlineMath math={part} /></span> : <span key={i}>{part}</span>))}</>;
}

export default function GraphingPointsPage() {
  const [which, setWhich] = useState(0);
  const [points, setPoints] = useState<PlacedPoint[]>([]);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const [hintFor, setHintFor] = useState<{ x: number; y: number } | null>(null);
  // Hints open up after the first Check with a mistake, and a hint stays on
  // screen while points are moved - until its point is right.
  const [hintsOpen, setHintsOpen] = useState(false);
  const s = SAMPLES[which];
  const isStory = !!s.xAxis.title;

  function choose(i: number) {
    setWhich(i);
    setPoints([]);
    setChecked(null);
    setHintFor(null);
    setHintsOpen(false);
  }
  function change(next: PlacedPoint[]) {
    setPoints(next);
    setChecked(null);
  }
  // order doesn't matter: each placed point is matched to an answer it equals
  function check() {
    const left = [...s.points];
    const marked = points.map((p) => {
      const k = left.findIndex((a) => Math.abs(a.x - p.x) < 1e-9 && Math.abs(a.y - p.y) < 1e-9);
      if (k >= 0) left.splice(k, 1);
      return { ...p, status: (k >= 0 ? "right" : "wrong") as PlacedPoint["status"] };
    });
    setPoints(marked);
    const allRight = marked.every((p) => p.status === "right");
    setChecked(allRight ? "right" : "wrong");
    if (allRight) setHintFor(null);
    else {
      setHintsOpen(true);
      if (hintFor && marked.some((p) => p.status === "right" && Math.abs(p.x - hintFor.x) < 1e-9 && Math.abs(p.y - hintFor.y) < 1e-9)) setHintFor(null);
    }
  }
  // a point the student hasn't got right yet
  function showHint() {
    const left = [...s.points];
    points.filter((p) => p.status === "right").forEach((p) => {
      const k = left.findIndex((a) => Math.abs(a.x - p.x) < 1e-9 && Math.abs(a.y - p.y) < 1e-9);
      if (k >= 0) left.splice(k, 1);
    });
    setHintFor(left[0] ?? null);
  }

  const table = useMemo(() => isStory, [isStory]);

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Graphing points</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 20 }}>
        Plot every point, then press Check. (Trial version: the graph only.)
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {SAMPLES.map((x, i) => (
          <button
            key={x.name}
            onClick={() => choose(i)}
            style={{
              padding: "6px 12px", borderRadius: 999, fontSize: 13, cursor: "pointer",
              border: `1px solid ${i === which ? "var(--blue)" : "var(--line)"}`,
              background: i === which ? "var(--blue)" : "var(--card)",
              color: i === which ? "#fff" : "var(--ink)",
            }}
          >
            {x.name}
          </button>
        ))}
      </div>

      <style>{`
        .gp-wrap { container-type: inline-size; }
        .gp-card { display: grid; grid-template-columns: minmax(0, 72fr) minmax(0, 28fr); border: 1px solid var(--line); border-radius: 16px; background: var(--card); }
        .gp-graph { padding: 20px 16px 16px 12px; min-width: 0; }
        .gp-side { border-left: 1px solid var(--line); padding: 24px 22px; }
        @container (max-width: 819px) {
          .gp-card { display: flex; flex-direction: column; }
          .gp-side { order: -1; border-left: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; }
          .gp-graph { padding: 12px 6px 10px 2px; }
        }
      `}</style>
      <div className="gp-wrap">
        <div className="gp-card">
          <div className="gp-graph">
            <PointGraph key={which} xAxis={s.xAxis} yAxis={s.yAxis} points={points} onChange={change} maxPoints={s.points.length} />
          </div>
          <div className="gp-side">
            <div style={{ fontSize: 15, lineHeight: 1.5, marginBottom: 12 }}>{s.prompt}</div>
            {table ? (
              <table style={{ borderCollapse: "collapse", fontSize: 14, marginBottom: 14 }}>
                <thead>
                  <tr>
                    <th style={{ border: "1px solid var(--line)", padding: "4px 12px" }}>{s.xAxis.title}</th>
                    <th style={{ border: "1px solid var(--line)", padding: "4px 12px" }}>{s.yAxis.title}</th>
                  </tr>
                </thead>
                <tbody>
                  {s.points.map((p) => (
                    <tr key={`${p.x}`}>
                      <td style={{ border: "1px solid var(--line)", padding: "4px 12px", textAlign: "center" }}><InlineMath math={tex(p.x)} /></td>
                      <td style={{ border: "1px solid var(--line)", padding: "4px 12px", textAlign: "center" }}>?</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 14, lineHeight: 1.7 }}>{s.points.map((p, i) => (
                  <span key={i} style={{ whiteSpace: "nowrap", marginRight: 12 }}><InlineMath math={pairTex(p) + (i < s.points.length - 1 ? "," : "")} /></span>
                ))}</div>
            )}
            <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 12 }}>
              {points.length} of {s.points.length} points placed
              {points.length === s.points.length && !checked ? ". Tap a point to pick it up." : ""}
            </div>
            {checked === "wrong" && (
              <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 8 }}>Not quite. Move the red points and check again.</div>
            )}
            {hintsOpen && checked !== "right" && (
              <div style={{ marginBottom: 12 }}>
                {!hintFor ? (
                  <button
                    onClick={showHint}
                    style={{ padding: "7px 14px", borderRadius: 10, border: "1px solid var(--gold)", background: "#fdf6e3", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                  >
                    Hint
                  </button>
                ) : (
                  <div style={{ border: "1px solid var(--gold)", background: "#fdf6e3", borderRadius: 10, padding: "10px 12px", fontSize: 14, lineHeight: 1.5 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Hint for <InlineMath math={pairTex(hintFor)} /></div>
                    {hintSteps(hintFor, s.xAxis.step, s.yAxis.step).map((t, i) => (
                      <div key={i}><b>Step {i + 1}:</b> <Mixed text={t} /></div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {checked === "right" && <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 10 }}>All right!</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={check}
                disabled={points.length < s.points.length || checked === "right"}
                style={{
                  padding: "10px 18px", borderRadius: 10, border: 0, fontWeight: 700, fontSize: 14,
                  background: points.length < s.points.length || checked === "right" ? "var(--line)" : "var(--green)",
                  color: points.length < s.points.length || checked === "right" ? "var(--ink-soft)" : "#fff",
                  cursor: points.length < s.points.length || checked === "right" ? "default" : "pointer",
                }}
              >
                Check
              </button>
              <button
                onClick={() => choose(which)}
                style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--card)", fontSize: 14, cursor: "pointer" }}
              >
                Start over
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
