import { MONTHS_LONG } from "../lib/calc.ts";
import { LIMITS } from "../lib/limits.ts";
import type { AttendanceData } from "../lib/types.ts";
import { COUNT_OPTIONS } from "./options.ts";
import { Field, Segmented } from "./Field.tsx";

type Props = {
  data: AttendanceData;
  set: (patch: Partial<AttendanceData>) => void;
  errorFor: (field: string) => string | null;
  touch: (field: string) => void;
  thisYear: number;
};

export function SetupStep({ data: d, set, errorFor, touch, thisYear }: Props) {
  const years = Array.from({ length: 6 }, (_, i) => thisYear - 3 + i);
  if (d.startYear && !years.includes(d.startYear)) years.push(d.startYear);
  years.sort((a, b) => a - b);
  return (
    <div className="panel-body grid-2">
      <Field id="f-student" label="Student’s name" error={errorFor("student")}>
        {(aria) => (
          <input
            {...aria}
            maxLength={LIMITS.name}
            autoComplete="off"
            placeholder="First and last name"
            value={d.student}
            onChange={(e) => set({ student: e.target.value })}
            onBlur={() => touch("student")}
          />
        )}
      </Field>
      <Field id="f-school" label="School name" optional>
        {(aria) => (
          <input
            {...aria}
            maxLength={LIMITS.school}
            autoComplete="off"
            placeholder="Your homeschool’s name"
            value={d.school}
            onChange={(e) => set({ school: e.target.value })}
          />
        )}
      </Field>
      <fieldset className="field">
        <legend className="label">School year starts</legend>
        <div className="row">
          <label className="sr-only" htmlFor="f-startMonth">
            Start month
          </label>
          <select id="f-startMonth" className="grow-3" value={d.startMonth} onChange={(e) => set({ startMonth: Number(e.target.value) })}>
            {MONTHS_LONG.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-startYear">
            Start year
          </label>
          <select id="f-startYear" className="grow-2" value={d.startYear} onChange={(e) => set({ startYear: Number(e.target.value) })}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </fieldset>
      <div className="field">
        <span className="label" aria-hidden="true">
          What to count
        </span>
        <Segmented id="count-setup" label="What to count" value={d.count} options={COUNT_OPTIONS} onChange={(v) => set({ count: v })} />
      </div>
      <Field
        id="f-requiredDays"
        label="Required days"
        optional
        hint="Your state’s education department lists what it asks for. Not every state has a number."
        error={errorFor("requiredDays")}
      >
        {(aria) => (
          <input
            {...aria}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Number of days"
            value={d.requiredDays}
            onChange={(e) => set({ requiredDays: e.target.value })}
            onBlur={() => touch("requiredDays")}
          />
        )}
      </Field>
      {d.count === "hours" && (
        <Field id="f-requiredHours" label="Required hours" optional error={errorFor("requiredHours")}>
          {(aria) => (
            <input
              {...aria}
              inputMode="decimal"
              autoComplete="off"
              placeholder="Number of hours"
              value={d.requiredHours}
              onChange={(e) => set({ requiredHours: e.target.value })}
              onBlur={() => touch("requiredHours")}
            />
          )}
        </Field>
      )}
    </div>
  );
}
