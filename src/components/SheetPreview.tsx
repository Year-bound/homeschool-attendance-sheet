import type { Layout } from "../lib/layout.ts";

/** Text is drawn at 4× inside a ¼ scale so small print renders crisply. */
const T = 4;
const FAMILY = {
  serif: { fontFamily: "Times, 'Times New Roman', Georgia, serif", fontWeight: 400 },
  sans: { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 400 },
  sansMedium: { fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700 },
} as const;

/** Draws the exact layout the PDF uses, as SVG. A visual copy of the PDF: hidden from screen readers. */
export function SheetPreview({ layout, className = "" }: { layout: Layout; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ background: "#fff", display: "block" }}
    >
      {layout.items.map((it, i) =>
        it.kind === "text" ? (
          <text
            key={i}
            x={it.x * T}
            y={it.y * T}
            fontSize={it.size * T}
            transform={`scale(${1 / T})`}
            fill={it.color}
            style={FAMILY[it.font]}
            xmlSpace="preserve"
          >
            {it.text}
          </text>
        ) : it.kind === "line" ? (
          <line key={i} x1={it.x1} y1={it.y1} x2={it.x2} y2={it.y2} stroke={it.color} strokeWidth={it.width} strokeLinecap="round" />
        ) : (
          <rect
            key={i}
            x={it.x + (it.stroke ? (it.strokeWidth ?? 0.5) / 2 : 0)}
            y={it.y + (it.stroke ? (it.strokeWidth ?? 0.5) / 2 : 0)}
            width={it.w - (it.stroke ? (it.strokeWidth ?? 0.5) : 0)}
            height={it.h - (it.stroke ? (it.strokeWidth ?? 0.5) : 0)}
            fill={it.fill ?? "none"}
            stroke={it.stroke}
            strokeWidth={it.stroke ? (it.strokeWidth ?? 0.5) : undefined}
          />
        ),
      )}
    </svg>
  );
}
