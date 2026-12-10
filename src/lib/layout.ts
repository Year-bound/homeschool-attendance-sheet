// One layout engine for the attendance sheet: it places every mark on a US Letter
// page (612 × 792 pt), 12 months × 31 days. The PDF writer and the on-page preview
// both draw from its output, so what the parent sees is what downloads.
// Page geometry: 816 × 1056 px design at 0.75 pt/px.

import {
  dayHours,
  dayKey,
  daysIn,
  fmtNum,
  isWeekend,
  monthTotals,
  MONTHS_SHORT,
  schoolMonths,
  schoolYearLabel,
  schoolYearRange,
  yearTotals,
} from "./calc.ts";
import { CODE_LABEL, type AttendanceData, type Code } from "./types.ts";
import { wrap } from "./wrap.ts";

export type FontKey = "serif" | "sans" | "sansMedium";
export type Measure = (text: string, font: FontKey, size: number) => number;

export type TextItem = { kind: "text"; x: number; y: number; text: string; font: FontKey; size: number; color: string };
export type LineItem = { kind: "line"; x1: number; y1: number; x2: number; y2: number; width: number; color: string };
export type RectItem = { kind: "rect"; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; strokeWidth?: number };
export type Item = TextItem | LineItem | RectItem;

export type Layout = { width: number; height: number; items: Item[] };

export const PAGE = { width: 612, height: 792 };
const SIDE = 42;
const RIGHT = PAGE.width - SIDE;

const INK = "#17221E";
const TEXT2 = "#454E4B";
const TEXT3 = "#6B726F";
const RULE = "#17221E";
const HAIRLINE = "#E8E9E9";
const BOX = "#DADCDB";
const WEEKEND = "#F1F2F2";
const CODE_COLOR: Record<Code, string> = { school: INK, half: INK, sick: "#AE3329", holiday: TEXT3, field: "#2A5FAE" };

// Grid geometry
const DAY_X = 67.5; // left edge of day 1
const DAY_PITCH = 12.75;
const BOX_W = 12;
const BOX_H = 15;
const ROW_PITCH = 18.75;
const GRID_TOP = 172; // top of the first row

/** Draws the school-day tick as two strokes (the fonts have no ✓ glyph). */
function tick(x: number, y: number, w: number, h: number, color = INK, weight = 0.75): LineItem[] {
  const ax = x + w * 0.24,
    ay = y + h * 0.52;
  const bx = x + w * 0.43,
    by = y + h * 0.7;
  const cx = x + w * 0.78,
    cy = y + h * 0.3;
  return [
    { kind: "line", x1: ax, y1: ay, x2: bx, y2: by, width: weight, color },
    { kind: "line", x1: bx, y1: by, x2: cx, y2: cy, width: weight, color },
  ];
}

function codeMark(code: Code, x: number, y: number, w: number, h: number, size: number, measure: Measure): Item[] {
  if (code === "school") return tick(x, y, w, h);
  const text = code === "half" ? "½" : code === "sick" ? "S" : code === "holiday" ? "H" : "F";
  const tw = measure(text, "sansMedium", size);
  return [{ kind: "text", x: x + (w - tw) / 2, y: y + h / 2 + size * 0.36, text, font: "sansMedium", size, color: CODE_COLOR[code] }];
}

export function layoutAttendance(data: AttendanceData, measure: Measure): Layout {
  const items: Item[] = [];
  const text = (x: number, y: number, s: string, font: FontKey, size: number, color: string) =>
    items.push({ kind: "text", x, y, text: s, font, size, color });
  const center = (xc: number, y: number, s: string, font: FontKey, size: number, color: string) =>
    text(xc - measure(s, font, size) / 2, y, s, font, size, color);

  const blank = data.blank;
  const hours = data.count === "hours";
  const student = data.student.trim();
  const school = data.school.trim();
  const yearShort = schoolYearLabel(data.startYear, data.startMonth);
  const totals = yearTotals(data);

  // ── Header ────────────────────────────────────────────────────────────
  text(SIDE, 67.5, "Attendance record", "serif", 27, INK);
  // Shrink to a floor, then wrap: a long name or school never runs off the page or into the next column (W11).
  const fitLines = (s: string, font: FontKey, size: number, maxW: number, min: number) => {
    let z = size;
    while (z > min && measure(s, font, z) > maxW) z = Math.round((z - 0.25) * 100) / 100;
    return { size: z, lines: measure(s, font, z) <= maxW ? [s] : wrap(s, font, z, maxW, measure) };
  };
  const sub = fitLines([student, yearShort, school].filter(Boolean).join(" · "), "sans", 7.5, RIGHT - SIDE, 6.5);
  sub.lines.forEach((ln, i) => text(SIDE, 80 + i * sub.size * 1.2, ln, "sans", sub.size, TEXT3));
  items.push({ kind: "line", x1: SIDE, y1: 98, x2: RIGHT, y2: 98, width: 0.75, color: RULE });

  // ── Details row ───────────────────────────────────────────────────────
  const req = [
    totals.requiredDays !== null ? `${fmtNum(totals.requiredDays)} days` : "",
    totals.requiredHours !== null ? `${fmtNum(totals.requiredHours)} hours` : "",
  ].filter(Boolean);
  const details: [string, string][] = [
    ["Student", student],
    ["School year", schoolYearRange(data.startYear, data.startMonth, { year: data.endYear, month: data.endMonth })],
    ["Counting", hours ? "Days and hours" : "Days"],
  ];
  if (req.length) details.push(["Required", req.join(" · ")]);
  const colW = (RIGHT - SIDE) / 4;
  details.forEach(([label, value], i) => {
    const x = SIDE + i * colW;
    text(x, 119, label, "sans", 6.75, TEXT3);
    if (value) {
      const v = fitLines(value, "sans", 8.25, colW - 12, 6.5);
      v.lines.forEach((ln, j) => text(x, 132 + j * v.size * 1.2, ln, "sans", v.size, INK));
    } else items.push({ kind: "line", x1: x, y1: 133, x2: x + colW - 18, y2: 133, width: 0.5, color: BOX }); // to fill in by hand
  });

  // ── Grid ──────────────────────────────────────────────────────────────
  const totalCols = hours
    ? [
        { label: "Days", xc: 477 },
        { label: "Hours", xc: 507.75 },
        { label: "Total", xc: 538.5 },
      ]
    : [
        { label: "Days", xc: 492.5 },
        { label: "Total", xc: 538.5 },
      ];
  const headY = 161;
  for (let d = 1; d <= 31; d++) center(DAY_X + (d - 1) * DAY_PITCH + BOX_W / 2, headY, String(d), "sans", 4.9, TEXT3);
  for (const c of totalCols) center(c.xc, headY, c.label, "sans", 4.9, TEXT3);

  const months = schoolMonths(data.startYear, data.startMonth, { year: data.endYear, month: data.endMonth }); // the School's own months
  const mt = monthTotals(data);
  // Totals print up to the last month with a mark (later months stay empty, like the design).
  const lastMarked = mt.reduce((acc, m, i) => (m.marked ? i : acc), -1);

  months.forEach(({ year, month }, row) => {
    const top = GRID_TOP + row * ROW_PITCH;
    const mid = top + BOX_H / 2;
    text(SIDE, mid + 2.4, MONTHS_SHORT[month - 1], "sans", 6.75, INK);
    const n = daysIn(year, month);
    for (let d = 1; d <= n; d++) {
      const x = DAY_X + (d - 1) * DAY_PITCH;
      const weekend = isWeekend(year, month, d);
      items.push(
        weekend
          ? { kind: "rect", x, y: top, w: BOX_W, h: BOX_H, fill: WEEKEND }
          : { kind: "rect", x, y: top, w: BOX_W, h: BOX_H, fill: "#FFFFFF", stroke: BOX, strokeWidth: 0.5 },
      );
      if (blank) continue;
      const mark = data.days[dayKey(year, month, d)];
      if (mark) items.push(...codeMark(mark.code, x, top, BOX_W, BOX_H, 5.25, measure));
    }
    if (blank) {
      for (const c of totalCols)
        items.push({ kind: "rect", x: c.xc - 12, y: top, w: 24, h: BOX_H, fill: "#FFFFFF", stroke: BOX, strokeWidth: 0.5 });
    } else if (row <= lastMarked) {
      const m = mt[row];
      const vals = hours ? [fmtNum(m.days), fmtNum(m.hours), fmtNum(m.running)] : [fmtNum(m.days), fmtNum(m.running)];
      vals.forEach((v, i) => center(totalCols[i].xc, mid + 2.4, v, "sans", 6.75, INK));
    }
  });
  const gridBottom = GRID_TOP + 11 * ROW_PITCH + BOX_H;

  // ── Key ───────────────────────────────────────────────────────────────
  const keyTop = gridBottom + 21;
  let kx = SIDE;
  const keyCodes: Code[] = ["school", "half", "sick", "holiday", "field"];
  for (const code of keyCodes) {
    items.push({ kind: "rect", x: kx, y: keyTop, w: 12, h: 15, fill: "#FFFFFF", stroke: BOX, strokeWidth: 0.5 });
    items.push(...codeMark(code, kx, keyTop, 12, 15, 5.25, measure));
    const label = CODE_LABEL[code];
    text(kx + 17, keyTop + 10, label, "sans", 6.75, TEXT2);
    kx += 17 + measure(label, "sans", 6.75) + 21;
  }
  items.push({ kind: "rect", x: kx, y: keyTop, w: 12, h: 15, fill: WEEKEND });
  text(kx + 17, keyTop + 10, "Weekend", "sans", 6.75, TEXT2);

  const ruleY = keyTop + 41;
  items.push({ kind: "line", x1: SIDE, y1: ruleY, x2: RIGHT, y2: ruleY, width: 0.5, color: HAIRLINE });

  // ── Summary boxes ─────────────────────────────────────────────────────
  const boxes: [string, string][] = [["School days completed", blank ? "" : fmtNum(totals.days)]];
  if (hours) boxes.push(["Hours", blank ? "" : fmtNum(totals.hours)]);
  const both = totals.requiredHours !== null;
  if (totals.requiredDays !== null || blank) {
    boxes.push([both ? "Required days" : "Required", totals.requiredDays !== null ? fmtNum(totals.requiredDays) : ""]);
    boxes.push([both ? "Days remaining" : "Remaining", blank || totals.remainingDays === null ? "" : fmtNum(totals.remainingDays)]);
  }
  if (totals.requiredHours !== null) {
    boxes.push(["Required hours", fmtNum(totals.requiredHours)]);
    boxes.push(["Hours remaining", blank || totals.remainingHours === null ? "" : fmtNum(totals.remainingHours)]);
  }
  const gap = 13.5;
  const per = Math.min(4, boxes.length);
  const bw = (RIGHT - SIDE - gap * (per - 1)) / per;
  const bh = 48;
  boxes.forEach(([label, value], i) => {
    const r = Math.floor(i / per);
    const c = i % per;
    const x = SIDE + c * (bw + gap);
    const y = ruleY + 19 + r * (bh + 9);
    items.push({ kind: "rect", x, y, w: bw, h: bh, fill: "#FFFFFF", stroke: BOX, strokeWidth: 0.5 });
    text(x + 11, y + 15, label, "sans", 6.75, TEXT3);
    if (value) text(x + 11, y + 35, value, "serif", 15, INK);
  });
  const boxRows = Math.ceil(boxes.length / per);
  const noteY = ruleY + 19 + boxRows * bh + (boxRows - 1) * 9 + 20;
  text(
    SIDE,
    noteY,
    "Half days count as half. Field trips count as school days. Sick days and holidays are not counted as missed days.",
    "sans",
    6.75,
    TEXT3,
  );

  // ── Signature + footer ────────────────────────────────────────────────
  const sigY = 709.5;
  const half = (RIGHT - SIDE - 36) / 2;
  items.push({ kind: "line", x1: SIDE, y1: sigY, x2: SIDE + half, y2: sigY, width: 0.75, color: INK });
  items.push({ kind: "line", x1: SIDE + half + 36, y1: sigY, x2: RIGHT, y2: sigY, width: 0.75, color: INK });
  text(SIDE, sigY + 12, "Parent", "sans", 6.75, TEXT3);
  text(SIDE + half + 36, sigY + 12, "Date", "sans", 6.75, TEXT3);
  text(SIDE, 744, "Parent-kept record · Made with Yearbound", "sans", 5.6, "#A2A7A5");

  return { ...PAGE, items };
}

/** Hours on a day, for the preview label (only on counting days). */
export const hoursLabel = (h: number) => `${fmtNum(h)} h`;
export { dayHours };
