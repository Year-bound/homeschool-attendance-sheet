import type { AttendanceData, Code, DayMark } from "./types.ts";

// localStorage only: one versioned key, saved on every change.
export const STORAGE_KEY = "yb.attendance.v1";

/** The school year that's running on `today`: from July on, this year; before, last year. Default start: August. */
export function defaultStart(today: Date): { startYear: number; startMonth: number } {
  const y = today.getFullYear();
  return { startYear: today.getMonth() + 1 >= 7 ? y : y - 1, startMonth: 8 };
}

/** Static defaults (runs during prerender): the start year is filled in on mount. */
export function emptyData(): AttendanceData {
  return {
    student: "",
    school: "",
    startMonth: 8,
    startYear: 0,
    requiredDays: "",
    requiredHours: "",
    count: "days",
    blank: false,
    days: {},
  };
}

export function hasContent(d: AttendanceData): boolean {
  return Boolean(d.student.trim() || d.school.trim() || Object.keys(d.days).length || d.blank);
}

const CODES: Code[] = ["school", "half", "sick", "holiday", "field"];

export function load(): AttendanceData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: number; data?: Partial<AttendanceData> };
    if (parsed?.v !== 1 || !parsed.data) return null;
    const base = emptyData();
    const d = { ...base, ...parsed.data };
    // Keep only well-formed day marks so a bad entry never crashes the page.
    const days: Record<string, DayMark> = {};
    for (const [k, m] of Object.entries(parsed.data.days ?? {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && m && CODES.includes(m.code))
        days[k] = { code: m.code, hours: typeof m.hours === "number" ? m.hours : null };
    }
    d.days = days;
    if (!(d.startMonth >= 1 && d.startMonth <= 12)) d.startMonth = 8;
    if (!Number.isInteger(d.startYear)) d.startYear = 0;
    if (d.count !== "hours") d.count = "days";
    return d;
  } catch {
    return null;
  }
}

export function save(data: AttendanceData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, data }));
  } catch {
    /* storage full or blocked: the tool still works for this visit */
  }
}

export function clear(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
