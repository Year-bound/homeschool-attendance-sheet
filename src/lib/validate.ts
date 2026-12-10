import { monthTotals, target } from "./calc.ts";
import type { AttendanceData } from "./types.ts";

export type Step = "setup" | "days";
export type FieldId = "student" | "requiredDays" | "requiredHours" | "days" | "hours";

export type Problem = {
  field: FieldId;
  step: Step;
  /** Inline message next to the field. */
  message: string;
  /** Hint next to the button. */
  hint: string;
};

export const MAX_DAYS = 366;
export const MAX_HOURS = 9999;

export function check(d: AttendanceData): Problem[] {
  const out: Problem[] = [];
  // A blank sheet can leave the name for the pen.
  if (!d.blank && !d.student.trim()) {
    out.push({ field: "student", step: "setup", message: "Add the student’s name.", hint: "Add the student’s name to make the sheet." });
  }
  if (d.requiredDays.trim()) {
    const n = target(d.requiredDays, true);
    if (n === null || n > MAX_DAYS) {
      out.push({
        field: "requiredDays",
        step: "setup",
        message: `Use a whole number of days, from 1 to ${MAX_DAYS}. Or leave it empty.`,
        hint: "Check the required days to make the sheet.",
      });
    }
  }
  if (d.count === "hours" && d.requiredHours.trim()) {
    const n = target(d.requiredHours);
    if (n === null || n > MAX_HOURS) {
      out.push({
        field: "requiredHours",
        step: "setup",
        message: `Use a number of hours, from 1 to ${MAX_HOURS.toLocaleString("en-US")}. Or leave it empty.`,
        hint: "Check the required hours to make the sheet.",
      });
    }
  }
  if (!d.blank && monthTotals(d).every((m) => m.marked === 0)) {
    out.push({
      field: "days",
      step: "days",
      message: "Mark at least one day, or make a blank sheet.",
      hint: "Mark at least one day, or make a blank sheet to fill in by hand.",
    });
  }
  return out;
}

/** "Ada-Example-attendance.pdf" (blank, no name: "attendance-sheet.pdf"). */
export function pdfFilename(name: string): string {
  const ascii = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9\s'-]/g, " ")
    .replace(/'/g, "")
    .trim();
  const parts = ascii.split(/\s+/).filter(Boolean);
  if (!parts.length) return "attendance-sheet.pdf";
  const base = parts.length > 1 ? `${parts[0]}-${parts[parts.length - 1]}` : parts[0];
  return `${base}-attendance.pdf`;
}

/** Valid hours for one day: 0–24 in quarter hours. */
export function parseDayHours(raw: string): number | null | "bad" {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n > 24) return "bad";
  return Math.round(n * 4) / 4;
}
