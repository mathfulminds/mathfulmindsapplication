// A mapping diagram: the domain in an oval on the left, the range in an
// oval on the right, and an arrow from each x to its y. Each number is
// listed once, smallest at the top.

import { type Pt, setOf } from "@/lib/graph/graphingPoints";
import { type NumStyle, numText } from "@/lib/graph/scale";

const ROW = 30; // space for each number
const W = 250;
const LX = 55; // middle of the domain oval
const RX = 195; // middle of the range oval
const TOP = 26; // room for "Domain" and "Range"

export default function MappingDiagram({ points, style }: { points: Pt[]; style?: NumStyle }) {
  const show = (v: number) => numText(v, style);
  const dom = setOf(points.map((p) => p.x));
  const ran = setOf(points.map((p) => p.y));
  const rows = Math.max(dom.length, ran.length);
  const ovalH = rows * ROW + 16;
  const H = TOP + ovalH + 4;
  const cy = TOP + ovalH / 2;
  // each column's numbers, centered in its oval
  const yAt = (i: number, n: number) => cy + (i - (n - 1) / 2) * ROW;
  const at = (vs: number[], v: number) => vs.findIndex((u) => Math.abs(u - v) < 1e-6);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Mapping diagram" style={{ display: "block", maxWidth: "100%" }}>
      <defs>
        <marker id="md-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
        </marker>
      </defs>
      {[
        [LX, "Domain"],
        [RX, "Range"],
      ].map(([x, label]) => (
        <g key={label}>
          <text x={x} y={15} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--ink)" fontFamily="var(--font-body)">
            {label}
          </text>
          <ellipse cx={x} cy={cy} rx={38} ry={ovalH / 2} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.3} />
        </g>
      ))}
      {points.map((p, i) => {
        const y1 = yAt(at(dom, p.x), dom.length);
        const y2 = yAt(at(ran, p.y), ran.length);
        return <line key={i} x1={LX + 22} y1={y1} x2={RX - 24} y2={y2} stroke="var(--ink)" strokeWidth={1.2} markerEnd="url(#md-arrow)" />;
      })}
      {dom.map((v, i) => (
        <text key={`d${i}`} x={LX} y={yAt(i, dom.length) + 5} textAnchor="middle" fontSize={16} fill="var(--ink)" fontFamily="KaTeX_Main, Times New Roman, serif">
          {show(v)}
        </text>
      ))}
      {ran.map((v, i) => (
        <text key={`r${i}`} x={RX} y={yAt(i, ran.length) + 5} textAnchor="middle" fontSize={16} fill="var(--ink)" fontFamily="KaTeX_Main, Times New Roman, serif">
          {show(v)}
        </text>
      ))}
    </svg>
  );
}
