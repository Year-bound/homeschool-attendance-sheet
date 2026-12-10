import type { AttendanceData, DayMark } from "./types.ts";

// Example data (Ada Example, 2025–26, in progress): school days from Aug 18, 2025, with the usual
// breaks, a few half days, sick days and field trips, until 124 school days are counted (early March).
const BREAKS: [string, string][] = [
  ["2025-09-01", "2025-09-01"], // Labor Day
  ["2025-11-24", "2025-11-28"], // Thanksgiving week
  ["2025-12-22", "2026-01-02"], // Winter break
  ["2026-01-19", "2026-01-19"], // MLK Day
  ["2026-02-16", "2026-02-16"], // Presidents' Day
];
const SPECIAL: Record<string, DayMark> = {
  "2025-09-26": { code: "field", hours: 5 },
  "2025-10-14": { code: "sick" },
  "2025-10-31": { code: "half", hours: 2 },
  "2025-11-21": { code: "field", hours: 5 },
  "2026-01-23": { code: "sick" },
  "2026-02-13": { code: "half", hours: 2 },
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function exampleAttendance(): AttendanceData {
  const days: Record<string, DayMark> = {};
  let counted = 0;
  for (const d = new Date(2025, 7, 18); counted < 124; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    if (wd === 0 || wd === 6) continue;
    const k = iso(d);
    if (BREAKS.some(([a, b]) => k >= a && k <= b)) {
      days[k] = { code: "holiday" };
      continue;
    }
    const m = SPECIAL[k] ?? { code: "school" as const, hours: d.getDate() % 3 === 0 ? 4 : 4.5 };
    days[k] = m;
    counted += m.code === "half" ? 0.5 : m.code === "sick" || m.code === "holiday" ? 0 : 1;
  }
  return {
    student: "Ada Example",
    school: "Example Home Academy",
    startMonth: 8,
    startYear: 2025,
    requiredDays: "180",
    requiredHours: "",
    count: "hours",
    blank: false,
    days,
  };
}
