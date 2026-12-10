import { useState } from "react";
import { dayKey, daysIn, fmtNum, isWeekend, monthTotals, MONTHS_LONG, schoolMonths, weekday } from "../lib/calc.ts";
import { CODE_LABEL, CODE_VALUE, CYCLE, type AttendanceData, type Code, type DayMark } from "../lib/types.ts";
import { parseDayHours } from "../lib/validate.ts";
import { Segmented } from "./Field.tsx";
import { COUNT_OPTIONS } from "./options.ts";

type Props = {
  data: AttendanceData;
  setDays: (fn: (days: Record<string, DayMark>) => Record<string, DayMark>) => void;
  set: (patch: Partial<AttendanceData>) => void;
  monthIndex: number;
  setMonthIndex: (i: number) => void;
  selected: string | null;
  setSelected: (k: string | null) => void;
  error: string | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const KEY_ORDER: Code[] = ["school", "half", "sick", "holiday", "field"];

export function Tick({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.33 9.33l2.34 2.34 7-7.34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CodeMark({ code, size = 16 }: { code: Code; size?: number }) {
  if (code === "school") return <Tick size={size} />;
  return <span className="mark">{code === "half" ? "½" : code === "sick" ? "S" : code === "holiday" ? "H" : "F"}</span>;
}

export function DaysStep({ data: d, setDays, set, monthIndex, setMonthIndex, selected, setSelected, error }: Props) {
  const months = schoolMonths(d.startYear, d.startMonth);
  const { year, month } = months[monthIndex];
  const n = daysIn(year, month);
  const lead = weekday(year, month, 1);
  const hours = d.count === "hours";
  const monthName = MONTHS_LONG[month - 1];
  const mt = monthTotals(d)[monthIndex];
  const [hoursText, setHoursText] = useState<{ key: string; text: string } | null>(null);
  const [hoursError, setHoursError] = useState(false);
  const sel = selected ? d.days[selected] : undefined;
  const selCounts = sel && CODE_VALUE[sel.code] > 0;

  function cycle(key: string) {
    const cur = d.days[key];
    // In "Days and hours", the first click on a marked day picks it for its hours; the next click changes it.
    if (hours && cur && selected !== key) {
      setSelected(key);
      return;
    }
    const next = CYCLE[(CYCLE.indexOf(cur?.code ?? null) + 1) % CYCLE.length];
    setDays((days) => {
      const out = { ...days };
      if (next) out[key] = { code: next, hours: cur?.hours ?? null };
      else delete out[key];
      return out;
    });
    setSelected(next ? key : null);
    setHoursText(null);
    setHoursError(false);
  }

  function markWeekdays() {
    setDays((days) => {
      const out = { ...days };
      for (let day = 1; day <= n; day++) {
        const k = dayKey(year, month, day);
        if (!isWeekend(year, month, day) && !out[k]) out[k] = { code: "school", hours: null };
      }
      return out;
    });
  }

  function clearMonth() {
    setDays((days) => {
      const out = { ...days };
      for (let day = 1; day <= n; day++) delete out[dayKey(year, month, day)];
      return out;
    });
    setSelected(null);
  }

  function commitHours(text: string) {
    if (!selected) return;
    const v = parseDayHours(text);
    if (v === "bad") return setHoursError(true);
    setHoursError(false);
    setDays((days) => (days[selected] ? { ...days, [selected]: { ...days[selected], hours: v } } : days));
  }

  function fillMonthHours() {
    const h = sel?.hours;
    if (!h) return;
    setDays((days) => {
      const out = { ...days };
      for (let day = 1; day <= n; day++) {
        const k = dayKey(year, month, day);
        const m = out[k];
        if (m && CODE_VALUE[m.code] > 0 && !m.hours) out[k] = { ...m, hours: m.code === "half" ? h / 2 : h };
      }
      return out;
    });
  }

  const unmarkedWeekdays = Array.from({ length: n }, (_, i) => i + 1).some(
    (day) => !isWeekend(year, month, day) && !d.days[dayKey(year, month, day)],
  );
  const selDate = selected ? new Date(`${selected}T12:00:00`) : null;
  const selLabel = selDate ? `${WEEKDAYS_LONG[(selDate.getDay() + 6) % 7]}, ${MONTHS_LONG[selDate.getMonth()]} ${selDate.getDate()}` : "";
  const hoursValue = hoursText && hoursText.key === selected ? hoursText.text : sel?.hours ? String(sel.hours) : "";

  return (
    <div className="panel-body days">
      <div className="days-top">
        <div className="month-nav">
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous month"
            disabled={monthIndex === 0}
            onClick={() => setMonthIndex(monthIndex - 1)}
          >
            ‹
          </button>
          <h3 aria-live="polite">
            {monthName} {year}
          </h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next month"
            disabled={monthIndex === months.length - 1}
            onClick={() => setMonthIndex(monthIndex + 1)}
          >
            ›
          </button>
        </div>
        <Segmented id="count-days" label="What to count" value={d.count} options={COUNT_OPTIONS} onChange={(v) => set({ count: v })} />
      </div>
      <div className="days-main">
        <div className={d.blank ? "calendar is-off" : "calendar"} aria-disabled={d.blank || undefined}>
          <div className="cal-grid" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w} className="cal-head">
                {w}
              </span>
            ))}
          </div>
          <div className="cal-grid" role="group" aria-label={`${monthName} ${year}`}>
            {Array.from({ length: lead }, (_, i) => (
              <span key={`b${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: n }, (_, i) => {
              const day = i + 1;
              const k = dayKey(year, month, day);
              const m = d.days[k];
              const h = m && CODE_VALUE[m.code] > 0 && m.hours ? m.hours : null;
              const label = `${WEEKDAYS_LONG[(lead + i) % 7]}, ${monthName} ${day}: ${m ? CODE_LABEL[m.code] : "not marked"}${hours && h ? `, ${fmtNum(h)} hours` : ""}`;
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={label}
                  aria-pressed={selected === k}
                  tabIndex={d.blank ? -1 : 0}
                  onClick={() => cycle(k)}
                  className="day"
                  data-code={m?.code}
                  data-weekend={isWeekend(year, month, day) || undefined}
                  data-selected={(hours && selected === k) || undefined}
                >
                  <span className="day-top">
                    <span className="day-num">{day}</span>
                    {m && <CodeMark code={m.code} />}
                  </span>
                  {hours && h !== null && <span className="day-hours">{fmtNum(h)} h</span>}
                </button>
              );
            })}
          </div>
          <p id="f-days-err" className="error" role="alert" tabIndex={-1}>
            {error ?? ""}
          </p>
        </div>
        <div className="side">
          <div>
            <p className="small muted">Click a day to change it</p>
            <ul className="key">
              {KEY_ORDER.map((c) => (
                <li key={c}>
                  <span className="key-swatch" data-code={c} aria-hidden="true">
                    <CodeMark code={c} size={14} />
                  </span>
                  {CODE_LABEL[c]}
                </li>
              ))}
            </ul>
          </div>
          {hours && sel && selCounts && (
            <div className="field">
              <label htmlFor="f-hours" className="label">
                Hours on {selLabel}
              </label>
              <input
                id="f-hours"
                inputMode="decimal"
                autoComplete="off"
                placeholder="4.5"
                aria-invalid={hoursError || undefined}
                aria-describedby={hoursError ? "f-hours-err" : undefined}
                value={hoursValue}
                onChange={(e) => {
                  setHoursText({ key: selected!, text: e.target.value });
                  commitHours(e.target.value);
                }}
              />
              <p id="f-hours-err" className="error" role="alert">
                {hoursError ? "Hours in a day go from 0 to 24." : ""}
              </p>
              {sel.hours ? (
                <button type="button" onClick={fillMonthHours} className="link">
                  Use on {monthName} days without hours
                </button>
              ) : null}
            </div>
          )}
          <button type="button" className="btn btn-secondary" onClick={markWeekdays} disabled={d.blank || !unmarkedWeekdays}>
            Mark all weekdays in {monthName}
          </button>
          <div className="month-total">
            <p className="small muted">{monthName}</p>
            <p className="big">
              {fmtNum(mt.days)} {mt.days === 1 ? "day" : "days"}
              {hours ? ` · ${fmtNum(mt.hours)} h` : ""}
            </p>
            <div className="row-between">
              <p className="small muted">Running total: {fmtNum(mt.running)} days</p>
              {mt.marked > 0 && !d.blank && (
                <button type="button" onClick={clearMonth} className="link small">
                  Clear {monthName}
                </button>
              )}
            </div>
          </div>
          <label className="switch-row">
            <span>Make a blank sheet to fill in by hand</span>
            <input type="checkbox" role="switch" className="switch" checked={d.blank} onChange={(e) => set({ blank: e.target.checked })} />
          </label>
        </div>
      </div>
    </div>
  );
}
