"use client";

// Graphing Points: plot every point the problem asks for, then Check.
// Problems come four ways (a list, a table, a story, inputs and outputs);
// see docs/graphing-points-design.md.

import { useEffect, useState } from "react";
import GraphingActivity from "@/components/graph/GraphingActivity";
import { type GraphProblem, generateGraphingProblem } from "@/lib/graph/graphingPoints";

export default function GraphingPointsPage() {
  const [problem, setProblem] = useState<GraphProblem | null>(null);
  const [count, setCount] = useState(0);
  // made in the browser only, so the page and the server agree
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so made after the page loads
    setProblem(generateGraphingProblem());
  }, []);

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Graphing points</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 24 }}>Plot every point on the graph, then press Check.</p>
      {problem ? (
        <GraphingActivity
          key={count}
          problem={problem}
          onNew={() => {
            setProblem(generateGraphingProblem(problem.kind));
            setCount((n) => n + 1);
          }}
        />
      ) : (
        <div style={{ minHeight: 600 }} />
      )}
    </div>
  );
}
