import { describe, expect, it } from "vitest";
import { defaultStart, hasContent, emptyData } from "./store.ts";

describe("defaultStart", () => {
  it("starts the school year in August, last year before July", () => {
    expect(defaultStart(new Date(2026, 11, 10))).toEqual({ startYear: 2026, startMonth: 8 });
    expect(defaultStart(new Date(2026, 6, 1))).toEqual({ startYear: 2026, startMonth: 8 });
    expect(defaultStart(new Date(2026, 5, 30))).toEqual({ startYear: 2025, startMonth: 8 });
  });
});

describe("hasContent", () => {
  it("is false for an empty sheet", () => {
    expect(hasContent(emptyData())).toBe(false);
    expect(hasContent({ ...emptyData(), student: "Ada" })).toBe(true);
    expect(hasContent({ ...emptyData(), blank: true })).toBe(true);
  });
});
