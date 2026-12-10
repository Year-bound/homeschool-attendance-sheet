// Attendance sheet data: one school year (12 months from the start month).

/** ✓ school day · ½ half day · F field trip · S sick · H holiday. */
export type Code = "school" | "half" | "sick" | "holiday" | "field";
export type CountMode = "days" | "hours";

export type DayMark = { code: Code; hours?: number | null };

export type AttendanceData = {
  student: string;
  school: string;
  /** 1–12. */
  startMonth: number;
  startYear: number;
  /** The school year's last month (1–12) and its year, when known (the app's School year). Without it the record runs
   *  12 months from the start month, as the free maker does. */
  endMonth?: number;
  endYear?: number;
  /** Raw field text; empty = no target. */
  requiredDays: string;
  requiredHours: string;
  count: CountMode;
  /** Print empty boxes to fill in by hand. */
  blank: boolean;
  /** Keyed "YYYY-MM-DD". */
  days: Record<string, DayMark>;
};

/** Click order on a day: school → half → sick → holiday → field trip → clear. */
export const CYCLE: (Code | null)[] = ["school", "half", "sick", "holiday", "field", null];

/** How much each code counts toward school days. Sick days and holidays are never "missing". */
export const CODE_VALUE: Record<Code, number> = { school: 1, half: 0.5, field: 1, sick: 0, holiday: 0 };

export const CODE_LABEL: Record<Code, string> = {
  school: "School day",
  half: "Half day",
  sick: "Sick",
  holiday: "Holiday",
  field: "Field trip",
};

/** The letter printed in the box (the school day is a drawn tick). */
export const CODE_MARK: Record<Code, string> = { school: "✓", half: "½", sick: "S", holiday: "H", field: "F" };
