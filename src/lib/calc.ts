// Totals for the attendance sheet. Pure functions: the page, the PDF and the tests share them.

import { CODE_VALUE, type AttendanceData, type DayMark } from "./types.ts";

export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type MonthRef = { year: number; month: number }; // month 1–12

export const dayKey = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** 0 = Monday … 6 = Sunday. */
export const weekday = (year: number, month: number, day: number) => (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
export const isWeekend = (year: number, month: number, day: number) => weekday(year, month, day) >= 5;

/** The months of the school year, in order, from the start month: through the end month when it's given (at most 12),
 *  else 12. */
export function schoolMonths(startYear: number, startMonth: number, end?: { year?: number; month?: number }): MonthRef[] {
  const span = end?.year && end?.month ? (end.year - startYear) * 12 + (end.month - startMonth) + 1 : 12;
  const length = span >= 1 && span <= 12 ? span : 12;
  return Array.from({ length }, (_, i) => {
    const m = startMonth - 1 + i;
    return { year: startYear + Math.floor(m / 12), month: (m % 12) + 1 };
  });
}

/** "2025–26", or "2026" for a January start. */
export function schoolYearLabel(startYear: number, startMonth: number): string {
  if (startMonth === 1) return String(startYear);
  return `${startYear}–${String((startYear + 1) % 100).padStart(2, "0")}`;
}

/** "Aug 2025 – Jul 2026" (or through the end month when it's given: "Aug 2026 – May 2027") */
export function schoolYearRange(startYear: number, startMonth: number, end?: { year?: number; month?: number }): string {
  const ms = schoolMonths(startYear, startMonth, end);
  const a = ms[0];
  const b = ms[ms.length - 1];
  return `${MONTHS_SHORT[a.month - 1]} ${a.year} – ${MONTHS_SHORT[b.month - 1]} ${b.year}`;
}

/** Hours only count on days that count (school, half, field trip). */
export function dayHours(mark: DayMark | undefined): number {
  if (!mark || CODE_VALUE[mark.code] === 0) return 0;
  const h = Number(mark.hours);
  return Number.isFinite(h) && h > 0 ? h : 0;
}

export type MonthTotal = MonthRef & { days: number; hours: number; running: number; runningHours: number; marked: number };

export function monthTotals(data: Pick<AttendanceData, "startYear" | "startMonth" | "days" | "endYear" | "endMonth">): MonthTotal[] {
  let running = 0;
  let runningHours = 0;
  return schoolMonths(data.startYear, data.startMonth, { year: data.endYear, month: data.endMonth }).map(({ year, month }) => {
    let days = 0;
    let hours = 0;
    let marked = 0;
    for (let d = 1; d <= daysIn(year, month); d++) {
      const mark = data.days[dayKey(year, month, d)];
      if (!mark) continue;
      marked += 1;
      days += CODE_VALUE[mark.code];
      hours += dayHours(mark);
    }
    running += days;
    runningHours += hours;
    return { year, month, days, hours: round2(hours), running, runningHours: round2(runningHours), marked };
  });
}

/** Parses a target field: a positive number, or null when empty/invalid. */
export function target(raw: string, whole = false): number | null {
  const t = raw.trim().replace(/,/g, "");
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (whole && !Number.isInteger(n)) return null;
  return n;
}

export type YearTotals = {
  days: number;
  hours: number;
  requiredDays: number | null;
  requiredHours: number | null;
  /** Never below 0. Null without a target. */
  remainingDays: number | null;
  remainingHours: number | null;
};

export function yearTotals(data: AttendanceData): YearTotals {
  const months = monthTotals(data);
  const last = months[months.length - 1];
  const days = last.running;
  const hours = data.count === "hours" ? last.runningHours : 0;
  const requiredDays = target(data.requiredDays, true);
  const requiredHours = data.count === "hours" ? target(data.requiredHours) : null;
  return {
    days,
    hours,
    requiredDays,
    requiredHours,
    remainingDays: requiredDays === null ? null : Math.max(0, requiredDays - days),
    remainingHours: requiredHours === null ? null : round2(Math.max(0, requiredHours - hours)),
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** 124 · 16.5 · 4.25 (no trailing zeros). */
export function fmtNum(n: number): string {
  return String(round2(n)).replace(/\.0+$/, "");
}
