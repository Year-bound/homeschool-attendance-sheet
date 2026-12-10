import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { fmtNum, schoolMonths, yearTotals } from "../lib/calc.ts";
import type { Layout } from "../lib/layout.ts";
import { firstName, possessive } from "../lib/names.ts";
import { clear, defaultStart, emptyData, hasContent, load, save } from "../lib/store.ts";
import type { AttendanceData, DayMark } from "../lib/types.ts";
import { check, pdfFilename, type Step } from "../lib/validate.ts";
import { DaysStep } from "./DaysStep.tsx";
import { Modal } from "./Modal.tsx";
import { SetupStep } from "./SetupStep.tsx";
import { SheetPreview } from "./SheetPreview.tsx";

type View = "fill" | "making" | "result" | "ready";
type Built = { layout: Layout; url: string; filename: string; missing: string[] };

const STEPS: { key: Step; label: string }[] = [
  { key: "setup", label: "Setup" },
  { key: "days", label: "Mark days" },
];

/** The month to open on: this month if it's inside the school year, else the first month. */
function openingMonth(d: AttendanceData, today: Date): number {
  const i = schoolMonths(d.startYear, d.startMonth).findIndex((m) => m.year === today.getFullYear() && m.month === today.getMonth() + 1);
  return i < 0 ? 0 : i;
}

/** What this browser saved, or a new sheet for the school year running today. */
function initialData(today: Date): { data: AttendanceData; saved: boolean } {
  const saved = load();
  const d = saved ?? emptyData();
  if (!d.startYear) Object.assign(d, defaultStart(today));
  return { data: d, saved: Boolean(saved && hasContent(saved)) };
}

export function App() {
  const [init] = useState(() => initialData(new Date()));
  const [data, setData] = useState<AttendanceData>(init.data);
  const [returning, setReturning] = useState(init.saved);
  const [view, setView] = useState<View>("fill");
  const [step, setStep] = useState<Step>(init.saved ? "days" : "setup");
  const [monthIndex, setMonthIndex] = useState(() => openingMonth(init.data, new Date()));
  const [selected, setSelected] = useState<string | null>(null);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [showAll, setShowAll] = useState(false);
  const [built, setBuilt] = useState<Built | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const thisYear = useMemo(() => new Date().getFullYear(), []);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstView = useRef(true);
  const pendingFocus = useRef<string | null>(null);
  const stepRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => save(data), [data]);

  // Move focus to the heading when the view changes (not on first load).
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    if ((headingRef.current?.getBoundingClientRect().top ?? 0) < 0) headingRef.current?.scrollIntoView({ block: "start" });
  }, [view]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    const el = document.getElementById(pendingFocus.current);
    pendingFocus.current = null;
    el?.focus();
    el?.scrollIntoView({ block: "center" });
  });

  const problems = useMemo(() => check(data), [data]);
  const sums = useMemo(() => yearTotals(data), [data]);
  const problemByField = useMemo(() => new Map<string, string>(problems.map((p) => [p.field, p.message])), [problems]);
  const errorFor = useCallback(
    (field: string) => (showAll || touched.has(field) ? (problemByField.get(field) ?? null) : null),
    [showAll, touched, problemByField],
  );
  const touch = useCallback((field: string) => setTouched((t) => (t.has(field) ? t : new Set(t).add(field))), []);

  const set = (patch: Partial<AttendanceData>) => {
    setData((d) => ({ ...d, ...patch }));
    // A new start month/year moves the calendar back to the year's first month.
    if (patch.startMonth !== undefined || patch.startYear !== undefined) setMonthIndex(0);
  };
  const setDays = (fn: (days: Record<string, DayMark>) => Record<string, DayMark>) => setData((d) => ({ ...d, days: fn(d.days) }));

  const first = problems[0];
  const ready = problems.length === 0;

  function goToProblem() {
    if (!first) return;
    setShowAll(true);
    setStep(first.step);
    pendingFocus.current = first.field === "days" ? "f-days-err" : `f-${first.field}`;
  }

  async function make() {
    if (!ready) return goToProblem();
    setFailed(false);
    setView("making");
    try {
      const { buildAttendancePdf } = await import("../lib/pdf.ts");
      const out = await buildAttendancePdf(data);
      const url = URL.createObjectURL(new Blob([out.bytes as BlobPart], { type: "application/pdf" }));
      if (built) URL.revokeObjectURL(built.url);
      setBuilt({ layout: out.layout, url, filename: pdfFilename(data.student), missing: out.missing });
      setView("result");
    } catch {
      setFailed(true);
    }
  }

  function download() {
    if (!built) return;
    const a = document.createElement("a");
    a.href = built.url;
    a.download = built.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setView("ready");
  }

  function clearAll() {
    setConfirmClear(false);
    clear();
    if (built) URL.revokeObjectURL(built.url);
    setBuilt(null);
    const today = new Date();
    const d = { ...emptyData(), ...defaultStart(today) };
    setData(d);
    setMonthIndex(openingMonth(d, today));
    setSelected(null);
    setReturning(false);
    setTouched(new Set());
    setShowAll(false);
    setStep("setup");
    setView("fill");
    pendingFocus.current = "f-student";
  }

  const name = firstName(data.student);
  const heading =
    view === "result"
      ? name
        ? `Here’s ${possessive(name)} attendance record`
        : "Here’s your attendance sheet"
      : view === "ready"
        ? "Your attendance sheet is ready"
        : "Homeschool attendance sheet";

  const stepDone = (k: Step) => !problems.some((p) => p.step === k);
  const onStepKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = STEPS[(i + dir + STEPS.length) % STEPS.length].key;
    setStep(next);
    stepRefs.current[next]?.focus();
  };

  const hoursOn = data.count === "hours";
  const summaryLine = data.blank
    ? "Blank sheet: every box prints empty, with the key and total boxes."
    : !data.student.trim() && sums.days === 0
      ? ""
      : [
          data.student.trim(),
          `${fmtNum(sums.days)} school ${sums.days === 1 ? "day" : "days"}`,
          hoursOn ? `${fmtNum(sums.hours)} hours so far` : "",
        ]
          .filter(Boolean)
          .join(" · ");
  const hintTouched = first && (showAll || touched.has(first.field));

  return (
    <main className="page">
      <header className="hero">
        <h1 ref={headingRef} tabIndex={-1}>
          {heading}
        </h1>
        <p className="lead">
          {view === "result" ? (
            "Check it over, then download the PDF."
          ) : view === "ready" && built ? (
            <>
              Check your downloads for <strong>{built.filename}</strong>.
            </>
          ) : (
            "Mark each school day and its hours, and the days, hours and days left add up for you. Free, printable, for any school year, with the year as a one-page PDF record."
          )}
        </p>
      </header>

      {view === "fill" && (
        <section className="card" aria-label="Attendance sheet">
          {returning && (
            <div className="banner">
              <p>Welcome back. Your attendance sheet{name ? ` for ${name}` : ""} is saved here.</p>
              <button type="button" className="link" onClick={() => setConfirmClear(true)}>
                Start a new one
              </button>
            </div>
          )}
          <div role="tablist" aria-label="Steps" className="tabs">
            {STEPS.map((s, i) => {
              const active = s.key === step;
              const done = !active && stepDone(s.key);
              return (
                <button
                  key={s.key}
                  ref={(el) => {
                    stepRefs.current[s.key] = el;
                  }}
                  role="tab"
                  id={`step-tab-${s.key}`}
                  aria-selected={active}
                  aria-controls={`step-panel-${s.key}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setStep(s.key)}
                  onKeyDown={(e) => onStepKey(e, i)}
                  className="tab"
                  data-state={active ? "active" : done ? "done" : "todo"}
                >
                  <span className="tab-num" aria-hidden="true">
                    {done ? "✓" : i + 1}
                  </span>
                  {s.label}
                  {done && <span className="sr-only"> (complete)</span>}
                </button>
              );
            })}
          </div>
          <div role="tabpanel" id={`step-panel-${step}`} aria-labelledby={`step-tab-${step}`}>
            {step === "setup" ? (
              <SetupStep data={data} set={set} errorFor={errorFor} touch={touch} thisYear={thisYear} />
            ) : (
              <DaysStep
                data={data}
                set={set}
                setDays={setDays}
                monthIndex={monthIndex}
                setMonthIndex={setMonthIndex}
                selected={selected}
                setSelected={setSelected}
                error={errorFor("days")}
              />
            )}
          </div>
          <div className="card-foot">
            <div className="foot-status" aria-live="polite">
              {first && hintTouched ? (
                <button type="button" onClick={goToProblem} className="link danger">
                  {first.hint}
                </button>
              ) : (
                <p className="small muted">{summaryLine}</p>
              )}
            </div>
            <div className="foot-actions">
              {step === "setup" ? (
                <button type="button" className="btn btn-ghost" onClick={() => setStep("days")}>
                  Next: Mark days →
                </button>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={() => setStep("setup")}>
                  Back: Setup
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                aria-disabled={!ready || undefined}
                aria-describedby={first ? "make-hint" : undefined}
                onClick={make}
              >
                Make my attendance sheet
              </button>
              {first && (
                <span id="make-hint" className="sr-only">
                  {first.hint}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {view === "making" && (
        <section className="card card-center" role="status" aria-live="polite">
          {failed ? (
            <>
              <p className="big">Something went wrong making the PDF.</p>
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={make}>
                  Try again
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setView("fill")}>
                  Edit details
                </button>
              </div>
            </>
          ) : (
            <p className="big">Making your attendance sheet…</p>
          )}
        </section>
      )}

      {view === "result" && built && (
        <section className="card result">
          <button type="button" className="sheet-btn" onClick={() => setZoom(true)} aria-label="Zoom in on the attendance sheet">
            <SheetPreview layout={built.layout} className="sheet" />
            <span className="pill">Click to zoom</span>
          </button>
          <div className="result-side">
            {data.blank ? (
              <ul className="checks">
                <li>A box for every day of the school year</li>
                <li>Key and total boxes printed</li>
                {built.missing.length > 0 && <li className="note">These characters can’t be printed: {built.missing.join(" ")}</li>}
                <li className="note">Fill it in by hand, then sign it</li>
              </ul>
            ) : (
              <div className="figures">
                <div>
                  <p className="huge">{fmtNum(sums.days)}</p>
                  <p className="small muted">School days completed</p>
                </div>
                {(hoursOn || sums.remainingDays !== null) && (
                  <div className="figure-row">
                    {hoursOn && <Figure value={fmtNum(sums.hours)} label="Hours" />}
                    {sums.remainingDays !== null && (
                      <Figure value={fmtNum(sums.remainingDays)} label={`Remaining of ${fmtNum(sums.requiredDays!)}`} />
                    )}
                    {sums.remainingDays === null && sums.remainingHours !== null && (
                      <Figure value={fmtNum(sums.remainingHours)} label={`Hours remaining of ${fmtNum(sums.requiredHours!)}`} />
                    )}
                  </div>
                )}
                {built.missing.length > 0 && <p className="note">These characters can’t be printed: {built.missing.join(" ")}</p>}
              </div>
            )}
            <div className="stack">
              <button type="button" className="btn btn-primary" onClick={download}>
                Download PDF
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setView("fill")}>
                Edit details
              </button>
            </div>
          </div>
        </section>
      )}

      {view === "ready" && built && (
        <section className="card result">
          <SheetPreview layout={built.layout} className="sheet sheet-small" />
          <div className="result-side">
            <h2>What to do next</h2>
            <ol className="next">
              <li>
                <strong>Print it.</strong> Or keep the PDF with your records.
              </li>
              <li>
                <strong>Keep marking.</strong> Come back to this browser and it’s saved.
              </li>
              <li>
                <strong>One per child.</strong> Make another for each child.
              </li>
            </ol>
            <div className="row">
              <button type="button" className="btn btn-secondary" onClick={download}>
                Download again
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setView("fill")}>
                Edit details
              </button>
            </div>
          </div>
        </section>
      )}

      <ul className="facts" aria-label="About this tool">
        <li>Free</li>
        <li>No sign-up</li>
        <li>Saved only in this browser</li>
      </ul>

      {built && (
        <Modal open={zoom} onClose={() => setZoom(false)} wide title={name ? `${possessive(name)} attendance record` : "Attendance sheet"}>
          <SheetPreview layout={built.layout} className="sheet" />
        </Modal>
      )}
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear this attendance sheet from this browser?"
        description="This can’t be undone."
      >
        <div className="row-between">
          <button type="button" className="btn btn-secondary" onClick={() => setConfirmClear(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={clearAll}>
            Clear attendance sheet
          </button>
        </div>
      </Modal>
    </main>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="figure">
      <p className="big">{value}</p>
      <p className="small muted">{label}</p>
    </div>
  );
}
