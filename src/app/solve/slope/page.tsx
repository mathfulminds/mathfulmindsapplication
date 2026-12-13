"use client";

// Slope: from a graph (draw the rise and run on the grid), or with the
// formula from two points, a table or a word problem. See
// docs/slope-design.md. The buttons at the top pick one kind, or All for a
// mix.

import { type CSSProperties, useEffect, useState } from "react";
import StepSolver from "@/components/solver/StepSolver";
import SlopeGraphActivity from "@/components/slope/SlopeGraphActivity";
import { generateSlopePointsInstance, generateSlopeStoryInstance, generateSlopeTableInstance } from "@/lib/skills/slope";
import { randomSlopeGraph, type SlopeGraphProblem } from "@/lib/slope/slopeGraph";

type Kind = "graph" | "points" | "table" | "story";
type Choice = "all" | Kind;
const CHOICES: [Choice, string][] = [
  ["all", "All"],
  ["graph", "From a graph"],
  ["points", "Two points"],
  ["table", "Tables"],
  ["story", "Word problems"],
];
const KINDS: Kind[] = ["graph", "points", "table", "story"];
const GENERATE = { points: generateSlopePointsInstance, table: generateSlopeTableInstance, story: generateSlopeStoryInstance };

export default function SlopePage() {
  const [choice, setChoice] = useState<Choice>("all");
  const [kind, setKind] = useState<Kind | null>(null);
  const [graph, setGraph] = useState<SlopeGraphProblem | null>(null);
  const [count, setCount] = useState(0);

  // a new problem of the chosen kind (All: a different kind from the last one)
  function next(c: Choice, last?: Kind | null) {
    const k = c === "all" ? KINDS.filter((x) => x !== last)[Math.floor(Math.random() * 3)] : c;
    setKind(k);
    if (k === "graph") setGraph(randomSlopeGraph());
    setCount((n) => n + 1);
  }
  // made in the browser only, so the page and the server agree
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so made after the page loads
    next("all");
  }, []);

  const pill = (active: boolean): CSSProperties => ({
    border: `1px solid ${active ? "var(--blue)" : "var(--line)"}`,
    borderRadius: 999,
    padding: "7px 16px",
    fontSize: 14,
    fontWeight: 700,
    cursor: active ? "default" : "pointer",
    background: active ? "var(--blue)" : "var(--card)",
    color: active ? "#fff" : "var(--ink)",
  });

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Slope</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 16 }}>Slope is rise over run: how much the line goes up or down for each step to the right.</p>
      <div role="group" aria-label="Kind of problem" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
        {CHOICES.map(([c, label]) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === choice}
            onClick={() => {
              if (c === choice) return;
              setChoice(c);
              next(c, kind);
            }}
            style={pill(c === choice)}
          >
            {label}
          </button>
        ))}
      </div>
      {kind === "graph" && graph ? (
        <SlopeGraphActivity key={count} problem={graph} onNew={() => next(choice, kind)} />
      ) : kind && kind !== "graph" ? (
        <StepSolver key={count} generate={GENERATE[kind]} skillName="Slope" onNewProblem={() => next(choice, kind)} />
      ) : (
        <div style={{ minHeight: 600 }} />
      )}
    </div>
  );
}
