import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { exampleAttendance } from "./example.ts";
import { layoutAttendance } from "./layout.ts";
import { buildAttendancePdf, printable } from "./pdf.ts";

const texts = (d = exampleAttendance()) =>
  layoutAttendance(d, (t, _f, size) => t.length * size * 0.5)
    .items.filter((i) => i.kind === "text")
    .map((i) => (i.kind === "text" ? i.text : ""));

describe("layout", () => {
  it("prints the totals and what's left", () => {
    const t = texts();
    expect(t).toContain("Attendance record");
    expect(t).toContain("School days completed");
    expect(t).toContain("124");
    expect(t).toContain("56"); // 180 − 124
  });
  it("leaves the boxes empty on a blank sheet", () => {
    const t = texts({ ...exampleAttendance(), blank: true });
    expect(t).not.toContain("124");
  });
});

describe("buildAttendancePdf", () => {
  it("writes a one-page US Letter PDF", async () => {
    const out = await buildAttendancePdf(exampleAttendance());
    const doc = await PDFDocument.load(out.bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
    expect(doc.getTitle()).toBe("Ada Example · Attendance record");
    expect(out.missing).toEqual([]);
  });
  it("reports characters the fonts can't print, and still builds", async () => {
    const out = await buildAttendancePdf({ ...exampleAttendance(), student: "Ada 李" });
    expect(out.missing).toEqual(["李"]);
    expect(out.bytes.length).toBeGreaterThan(1000);
  });
  it("replaces unprintable characters", () => {
    expect(printable("a李 b", new Set([97, 98]))).toBe("a? b");
  });
});
