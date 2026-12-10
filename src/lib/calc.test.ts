import { describe, expect, it } from "vitest";
import {
  dayHours,
  daysIn,
  fmtNum,
  isWeekend,
  monthTotals,
  schoolMonths,
  schoolYearLabel,
  schoolYearRange,
  target,
  weekday,
  yearTotals,
} from "./calc.ts";
import { exampleAttendance } from "./example.ts";
import { emptyData } from "./store.ts";
import type { AttendanceData } from "./types.ts";

const base = (patch: Partial<AttendanceData> = {}): AttendanceData => ({ ...emptyData(), startYear: 2025, startMonth: 8, ...patch });

describe("dates", () => {
  it("counts days in a month, leap years included", () => {
    expect(daysIn(2024, 2)).toBe(29);
    expect(daysIn(2025, 2)).toBe(28);
    expect(daysIn(2025, 12)).toBe(31);
  });
  it("numbers weekdays from Monday", () => {
    expect(weekday(2025, 9, 1)).toBe(0); // Monday
    expect(isWeekend(2025, 9, 6)).toBe(true);
    expect(isWeekend(2025, 9, 5)).toBe(false);
  });
});

describe("school year", () => {
  it("runs 12 months from the start month across the new year", () => {
    const ms = schoolMonths(2025, 8);
    expect(ms).toHaveLength(12);
    expect(ms[0]).toEqual({ year: 2025, month: 8 });
    expect(ms[5]).toEqual({ year: 2026, month: 1 });
    expect(ms[11]).toEqual({ year: 2026, month: 7 });
  });
  it("stops at an end month when given, and ignores a bad one", () => {
    expect(schoolMonths(2026, 8, { year: 2027, month: 5 })).toHaveLength(10);
    expect(schoolMonths(2026, 8, { year: 2025, month: 5 })).toHaveLength(12);
  });
  it("labels the year", () => {
    expect(schoolYearLabel(2025, 8)).toBe("2025–26");
    expect(schoolYearLabel(2026, 1)).toBe("2026");
    expect(schoolYearLabel(2099, 9)).toBe("2099–00");
    expect(schoolYearRange(2025, 8)).toBe("Aug 2025 – Jul 2026");
  });
});

describe("counting", () => {
  it("counts half days as half, field trips as full, sick days and holidays as zero", () => {
    const d = base({
      days: {
        "2025-08-18": { code: "school" },
        "2025-08-19": { code: "half" },
        "2025-08-20": { code: "field" },
        "2025-08-21": { code: "sick" },
        "2025-08-22": { code: "holiday" },
      },
    });
    const aug = monthTotals(d)[0];
    expect(aug.days).toBe(2.5);
    expect(aug.marked).toBe(5);
  });
  it("only counts hours on days that count", () => {
    expect(dayHours({ code: "school", hours: 4.5 })).toBe(4.5);
    expect(dayHours({ code: "sick", hours: 3 })).toBe(0);
    expect(dayHours({ code: "school", hours: null })).toBe(0);
    expect(dayHours(undefined)).toBe(0);
  });
  it("keeps a running total across months", () => {
    const d = base({ days: { "2025-08-18": { code: "school" }, "2025-09-02": { code: "school" }, "2025-09-03": { code: "half" } } });
    const mt = monthTotals(d);
    expect(mt[0].running).toBe(1);
    expect(mt[1].days).toBe(1.5);
    expect(mt[1].running).toBe(2.5);
    expect(mt[11].running).toBe(2.5);
  });
  it("ignores marks outside the school year", () => {
    const d = base({ days: { "2025-07-31": { code: "school" }, "2026-08-01": { code: "school" } } });
    expect(yearTotals(d).days).toBe(0);
  });
});

describe("targets", () => {
  it("parses targets", () => {
    expect(target("180", true)).toBe(180);
    expect(target("1,000")).toBe(1000);
    expect(target("180.5", true)).toBeNull();
    expect(target("0")).toBeNull();
    expect(target("  ")).toBeNull();
    expect(target("abc")).toBeNull();
  });
  it("works out what's left, never below zero", () => {
    const d = base({ requiredDays: "2", days: { "2025-08-18": { code: "school" } } });
    expect(yearTotals(d).remainingDays).toBe(1);
    const over = base({ requiredDays: "1", days: { "2025-08-18": { code: "school" }, "2025-08-19": { code: "school" } } });
    expect(yearTotals(over).remainingDays).toBe(0);
  });
  it("counts hours and required hours only in Days and hours", () => {
    const days = { "2025-08-18": { code: "school" as const, hours: 4 } };
    expect(yearTotals(base({ count: "days", requiredHours: "100", days })).hours).toBe(0);
    expect(yearTotals(base({ count: "days", requiredHours: "100", days })).requiredHours).toBeNull();
    const t = yearTotals(base({ count: "hours", requiredHours: "100", days }));
    expect(t.hours).toBe(4);
    expect(t.remainingHours).toBe(96);
  });
  it("matches the example year: 124 school days", () => {
    const t = yearTotals(exampleAttendance());
    expect(t.days).toBe(124);
    expect(t.remainingDays).toBe(56);
  });
});

describe("fmtNum", () => {
  it("drops trailing zeros and rounds to hundredths", () => {
    expect(fmtNum(124)).toBe("124");
    expect(fmtNum(16.5)).toBe("16.5");
    expect(fmtNum(4.256)).toBe("4.26");
  });
});
