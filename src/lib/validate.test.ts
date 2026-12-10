import { describe, expect, it } from "vitest";
import { emptyData } from "./store.ts";
import type { AttendanceData } from "./types.ts";
import { check, parseDayHours, pdfFilename } from "./validate.ts";

const base = (patch: Partial<AttendanceData> = {}): AttendanceData => ({ ...emptyData(), startYear: 2025, startMonth: 8, ...patch });
const fields = (d: AttendanceData) => check(d).map((p) => p.field);

describe("check", () => {
  it("needs a name and at least one marked day", () => {
    expect(fields(base())).toEqual(["student", "days"]);
    expect(fields(base({ student: "Ada", days: { "2025-08-18": { code: "school" } } }))).toEqual([]);
  });
  it("lets a blank sheet go without a name or marks", () => {
    expect(fields(base({ blank: true }))).toEqual([]);
  });
  it("checks required days are a whole number up to 366", () => {
    const ok = { student: "Ada", days: { "2025-08-18": { code: "school" as const } } };
    expect(fields(base({ ...ok, requiredDays: "180" }))).toEqual([]);
    expect(fields(base({ ...ok, requiredDays: "180.5" }))).toEqual(["requiredDays"]);
    expect(fields(base({ ...ok, requiredDays: "367" }))).toEqual(["requiredDays"]);
  });
  it("checks required hours only when counting hours", () => {
    const ok = { student: "Ada", days: { "2025-08-18": { code: "school" as const } } };
    expect(fields(base({ ...ok, requiredHours: "x" }))).toEqual([]);
    expect(fields(base({ ...ok, count: "hours", requiredHours: "x" }))).toEqual(["requiredHours"]);
    expect(fields(base({ ...ok, count: "hours", requiredHours: "10000" }))).toEqual(["requiredHours"]);
    expect(fields(base({ ...ok, count: "hours", requiredHours: "900.5" }))).toEqual([]);
  });
});

describe("parseDayHours", () => {
  it("accepts 0–24 in quarter hours", () => {
    expect(parseDayHours("")).toBeNull();
    expect(parseDayHours("4.5")).toBe(4.5);
    expect(parseDayHours("4.1")).toBe(4);
    expect(parseDayHours("25")).toBe("bad");
    expect(parseDayHours("-1")).toBe("bad");
    expect(parseDayHours("abc")).toBe("bad");
  });
});

describe("pdfFilename", () => {
  it("uses first and last name, ASCII only", () => {
    expect(pdfFilename("Ada Example")).toBe("Ada-Example-attendance.pdf");
    expect(pdfFilename("José María O'Brien")).toBe("Jose-OBrien-attendance.pdf");
    expect(pdfFilename("")).toBe("attendance-sheet.pdf");
    expect(pdfFilename("李")).toBe("attendance-sheet.pdf");
  });
});
