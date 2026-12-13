"use client";

// Graphing Points - part 1: the graph itself, tried on four sample problems.
// (Generated problems, hints and Why? come in part 2.)

import { useMemo, useState } from "react";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import { type Axis, fitAxis, formatNumber, standardAxis } from "@/lib/graph/scale";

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
];

const pair = (p: { x: number; y: number }) => `(${formatNumber(p.x)}, ${formatNumber(p.y)})`;

export default function GraphingPointsPage() {
  const [which, setWhich] = useState(0);
  const [points, setPoints] = useState<PlacedPoint[]>([]);
  const [checked, setChecked] = useState<null | "right" | "wrong">(null);
  const s = SAMPLES[which];
  const isStory = !!s.xAxis.title;

  function choose(i: number) {
    setWhich(i);
    setPoints([]);
    setChecked(null);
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
    setChecked(marked.every((p) => p.status === "right") ? "right" : "wrong");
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
                      <td style={{ border: "1px solid var(--line)", padding: "4px 12px", textAlign: "center" }}>{formatNumber(p.x)}</td>
                      <td style={{ border: "1px solid var(--line)", padding: "4px 12px", textAlign: "center" }}>?</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 14, lineHeight: 1.7 }}>{s.points.map((p, i) => (
                  <span key={i} style={{ whiteSpace: "nowrap", marginRight: 12 }}>{pair(p)}{i < s.points.length - 1 ? "," : ""}</span>
                ))}</div>
            )}
            <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 12 }}>
              {points.length} of {s.points.length} points placed
              {points.length === s.points.length && !checked ? ". Tap a point to pick it up." : ""}
            </div>
            {checked === "wrong" && (
              <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 10 }}>Not quite. Move the red points and check again.</div>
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
                onClick={() => change([])}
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
