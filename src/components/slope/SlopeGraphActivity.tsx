"use client";

// One "slope from a graph" problem: the student taps the start point, the
// corner straight up or down from it (the rise), then the other point (the
// run), and the app draws the slope triangle. Then the rise, the run and the
// slope, as multiple choice, and Why?. Give it a new key for each problem.

import { useId, useMemo, useState } from "react";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import {
  type Pt,
  type SlopeGraphProblem,
  PROMPTS,
  cornerOf,
  questions,
  riseHint,
  riseOf,
  runOf,
  whyLines,
} from "@/lib/slope/slopeGraph";

// Text with math between $ signs; fractions full size with room around them.
function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split("$").map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ display: "inline-block", verticalAlign: "middle", lineHeight: 1.2, margin: /\\frac/.test(part) ? "3px 1px" : 0, whiteSpace: "nowrap" }}>
            <InlineMath math={part.replace(/\\d?frac/g, "\\dfrac")} />
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

const btn = { padding: "10px 16px", borderRadius: 10, fontSize: 14, cursor: "pointer" };
const goldBox = { border: "1px solid var(--gold)", background: "#fdf6e3", borderRadius: 10, padding: "10px 12px", fontSize: 14, lineHeight: 1.55 };
const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;
const RISE = "var(--blue)";
const RUN = "var(--gold)";

type Phase = "start" | "rise" | "run" | "questions";

export default function SlopeGraphActivity({ problem: p, onNew }: { problem: SlopeGraphProblem; onNew?: () => void }) {
  const clip = "slope" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const rise = riseOf(p);
  const run = runOf(p);
  const corner = cornerOf(p);
  const qs = useMemo(() => questions(p).map((q) => ({ ...q, choices: [q.right, ...q.wrong].sort(() => Math.random() - 0.5) })), [p]);

  const [phase, setPhase] = useState<Phase>("start");
  const [note, setNote] = useState<string | null>(null); // "Not quite..." after a wrong tap
  const [hint, setHint] = useState(false);
  const [q, setQ] = useState(0); // which question
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [showWhy, setShowWhy] = useState(false);

  // a flat line has no rise to tap: straight to the run
  const afterStart = (): Phase => (rise === 0 ? "run" : "rise");

  function tap(c: Pt) {
    if (phase === "start") {
      if (same(c, p.a)) {
        setPhase(afterStart());
        setNote(rise === 0 ? "The two points are level, so the rise is 0." : null);
      } else setNote(run === 0 ? "Start from the lower point." : "Start from the point on the left.");
      setHint(false);
    } else if (phase === "rise") {
      if (same(c, corner)) {
        // a vertical line: the corner is the other point, and there's no run
        setPhase(run === 0 ? "questions" : "run");
        setNote(run === 0 ? "That's the other point, so the run is 0." : null);
        setHint(false);
      } else if (same(c, p.b)) setNote("Not quite. First go straight up or down, until you're level with the other point.");
      else setNote("Not quite.");
    } else if (phase === "run") {
      if (same(c, p.b)) {
        setPhase("questions");
        setNote(null);
        setHint(false);
      } else setNote("Not quite. Click or tap the other point.");
    }
  }

  // one step back: the last question, or the last tap
  function back() {
    setNote(null);
    setHint(false);
    setWrongPicks([]);
    if (phase === "questions" && q > 0) setQ(q - 1);
    else if (phase === "questions") setPhase(run === 0 ? "rise" : "run");
    else if (phase === "run" && rise !== 0) setPhase("rise");
    else setPhase("start");
    // a flat line skips the rise, so its run still says why
    if (phase === "questions" && q === 0 && run !== 0 && rise === 0) setNote("The two points are level, so the rise is 0.");
  }

  function pick(choice: string) {
    const cur = qs[q];
    if (choice !== cur.right) {
      setWrongPicks((w) => [...w, choice]);
      return;
    }
    setWrongPicks([]);
    if (q < qs.length - 1) setQ(q + 1);
    else {
      setDone(true);
      setNote(null);
    }
  }

  // what's drawn: the line, then the rise and run arrows as they're made
  const showRise = phase === "run" || phase === "questions";
  const showRun = phase === "questions";
  const points: PlacedPoint[] = [
    { ...p.a, status: "placed" },
    { ...p.b, status: "placed" },
  ];
  const extra = ({ sx, sy, font }: { sx: (x: number) => number; sy: (y: number) => number; font: number }) => {
    const lo = p.axis.min - 1;
    const hi = p.axis.max + 1;
    // the line, long enough to cross the grid, cut off at its edge
    const line =
      run === 0
        ? { x1: sx(p.a.x), y1: sy(lo), x2: sx(p.a.x), y2: sy(hi) }
        : { x1: sx(lo), y1: sy(p.a.y + (rise / run) * (lo - p.a.x)), x2: sx(hi), y2: sy(p.a.y + (rise / run) * (hi - p.a.x)) };
    const arrowHead = (x: number, y: number, dx: number, dy: number, color: string) => {
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const s = 7;
      return <polygon points={`${x},${y} ${x - ux * s * 1.5 - uy * s * 0.8},${y - uy * s * 1.5 + ux * s * 0.8} ${x - ux * s * 1.5 + uy * s * 0.8},${y - uy * s * 1.5 - ux * s * 0.8}`} fill={color} />;
    };
    const ax = sx(p.a.x);
    const ay = sy(p.a.y);
    const cx = sx(corner.x);
    const cy = sy(corner.y);
    const bx = sx(p.b.x);
    const by = sy(p.b.y);
    const labelAt = (x: number, y: number, text: string, color: string, anchor: "start" | "end" | "middle") => (
      <text x={x} y={y} textAnchor={anchor} fontFamily="var(--font-body)" fontWeight={700} fontSize={font} fill={color} stroke="#fff" strokeWidth={4} paintOrder="stroke">
        {text}
      </text>
    );
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={clip}>
            <rect x={sx(p.axis.min - 1)} y={sy(p.axis.max + 1)} width={sx(p.axis.max + 1) - sx(p.axis.min - 1)} height={sy(p.axis.min - 1) - sy(p.axis.max + 1)} />
          </clipPath>
        </defs>
        <line {...line} stroke="var(--ink-soft)" strokeWidth={2} clipPath={`url(#${clip})`} />
        {/* the start, once it's tapped */}
        {phase !== "start" && <circle cx={ax} cy={ay} r={12} fill="none" stroke={RISE} strokeWidth={2.5} />}
        {showRise && rise !== 0 && (
          <g>
            <line x1={ax} y1={ay} x2={cx} y2={cy + (rise > 0 ? 8 : -8)} stroke={RISE} strokeWidth={3} />
            {arrowHead(cx, cy, 0, cy - ay, RISE)}
            {labelAt(ax - 8, (ay + cy) / 2 + font * 0.35, `rise${done || q > 0 ? ` = ${rise}` : ""}`, RISE, "end")}
          </g>
        )}
        {showRun && run !== 0 && (
          <g>
            <line x1={cx} y1={cy} x2={bx - 8} y2={by} stroke={RUN} strokeWidth={3} />
            {arrowHead(bx, by, bx - cx, 0, RUN)}
            {labelAt((cx + bx) / 2, cy + (rise > 0 ? -10 : font + 8), `run${done || q > 1 ? ` = ${run}` : ""}`, "#9a7408", "middle")}
          </g>
        )}
      </g>
    );
  };

  const prompt =
    phase === "start" ? (run === 0 ? PROMPTS.startVertical : PROMPTS.start) : phase === "rise" ? PROMPTS.rise : phase === "run" ? PROMPTS.run : null;

  return (
    <div>
      <style>{`
        .sl-wrap { container-type: inline-size; }
        .sl-card {
          display: grid; grid-template-columns: minmax(0, 72fr) minmax(0, 28fr);
          grid-template-areas: "graph prob" "graph act"; grid-template-rows: auto 1fr;
          border: 1px solid var(--line); border-radius: 16px; background: var(--card);
        }
        .sl-graph { grid-area: graph; padding: 20px 16px 16px 12px; min-width: 0; }
        .sl-prob { grid-area: prob; border-left: 1px solid var(--line); padding: 24px 22px 8px; }
        .sl-act { grid-area: act; border-left: 1px solid var(--line); padding: 8px 22px 24px; }
        @container (max-width: 819px) {
          .sl-card { grid-template-columns: minmax(0, 1fr); grid-template-areas: "prob" "graph" "act"; grid-template-rows: auto; }
          .sl-prob { border-left: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; }
          .sl-act { border-left: 0; border-top: 1px solid var(--line); padding: 14px 16px; }
          .sl-graph { padding: 12px 6px 10px 2px; }
        }
      `}</style>
      <div className="sl-wrap">
        <div className="sl-card">
          <div className="sl-graph">
            <PointGraph
              xAxis={p.axis}
              yAxis={p.axis}
              points={points}
              onChange={() => {}}
              maxPoints={2}
              disabled={phase === "questions"}
              onTap={tap}
              extra={extra}
            />
          </div>

          <div className="sl-prob">
            <div style={{ fontSize: 15, lineHeight: 1.6 }}>Find the slope of the line.</div>
            {prompt && <div style={{ fontSize: 15, lineHeight: 1.6, fontWeight: 700, marginTop: 10 }}>{prompt}</div>}
          </div>

          <div className="sl-act">
            {note && (
              <div style={{ color: note.startsWith("Not quite") || note.startsWith("Start") ? "var(--coral)" : "var(--ink)", fontWeight: 700, marginBottom: 10 }}>{note}</div>
            )}
            {phase === "rise" && note?.startsWith("Not quite") && (
              <div style={{ marginBottom: 12 }}>
                {!hint ? (
                  <button onClick={() => setHint(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--gold)", background: "#fdf6e3", fontWeight: 700 }}>
                    Hint
                  </button>
                ) : (
                  <div style={goldBox}>
                    <Mixed text={riseHint(p)} />
                  </div>
                )}
              </div>
            )}

            {phase === "questions" && !done && (
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>{qs[q].prompt}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
                  {qs[q].choices.map((c) => {
                    const wrong = wrongPicks.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() => pick(c)}
                        disabled={wrong}
                        style={{
                          ...btn,
                          textAlign: "left",
                          fontSize: 16,
                          border: `1.5px solid ${wrong ? "var(--coral)" : "var(--line)"}`,
                          background: wrong ? "#fdecea" : "var(--card)",
                          color: "var(--ink)",
                          cursor: wrong ? "default" : "pointer",
                        }}
                      >
                        <Mixed text={c} />
                      </button>
                    );
                  })}
                </div>
                {wrongPicks.length > 0 && <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 8 }}>Not quite. Try again.</div>}
              </div>
            )}

            {done && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>
                  All right! The slope is <Mixed text={qs[2].right} />.
                </div>
                {!showWhy ? (
                  <button onClick={() => setShowWhy(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700 }}>
                    Why?
                  </button>
                ) : (
                  <div style={{ ...goldBox, border: "1px solid var(--line)", background: "var(--paper)" }}>
                    {whyLines(p).map((line, i) => (
                      <div key={i} style={{ marginBottom: i < 3 ? 8 : 0 }}>
                        <Mixed text={line} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {phase !== "start" && !done && (
              <button onClick={back} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700, color: "var(--ink)" }}>
                ← Previous step
              </button>
            )}
            {done && onNew && (
              <button onClick={onNew} style={{ ...btn, border: 0, fontWeight: 700, background: "var(--blue)", color: "#fff" }}>
                New problem
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
