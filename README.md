# Homeschool attendance sheet

Makes a one-page homeschool attendance record as a PDF. Free, runs in your browser, nothing is uploaded.

**Use it online:** https://yearbound.org/homeschool-attendance

![The attendance sheet, marking days in October](docs/screenshot.png)

## Features

- Mark each day of the school year: school day, half day, sick, holiday or field trip.
- Count days only, or days and hours (hours per day, with "use on this month's days without hours").
- Optional required days and hours, with what's left worked out for you.
- Mark all weekdays in a month in one click, or clear a month.
- Any school year: pick the start month and year; the sheet covers 12 months from there.
- Blank sheet option: every box prints empty, to fill in by hand.
- One-page US Letter PDF: a box per day, monthly and running totals, a key, summary boxes and a signature line. The on-page preview is drawn from the same layout as the PDF.

## How it works

- Days counted: school day = 1, half day = 0.5, field trip = 1, sick day and holiday = 0. Sick days and holidays are not counted as missed days.
- Hours count only on days that count (school, half day, field trip). A day's hours run from 0 to 24 and round to the quarter hour.
- Each month shows its days and hours plus a running total; totals print up to the last month with a mark.
- Remaining days or hours = required minus counted, never below zero. Required days must be a whole number from 1 to 366; required hours from 1 to 9,999.
- The default school year starts in August: from July on it's this year's, before July last year's.
- Your state's education department lists what it asks for. Not every state has a number.
- The PDF uses the standard PDF fonts (Times and Helvetica), which cover Latin text. Characters outside them print as "?" and the page tells you which ones before you download.

The logic lives in `src/lib/` (`calc.ts` counting, `validate.ts` checks, `layout.ts` page layout, `pdf.ts` PDF writer) and is covered by tests.

## Run it locally

```sh
npm install
npm run dev
npm test
npm run build
```

Node 20 or later.

## Privacy

Everything stays in your browser. The sheet is saved in this browser's localStorage (key `yb.attendance.v1`) so you can come back and keep marking; "Start a new one" clears it. There are no accounts, cookies, analytics or network requests, and the PDF is made on your device.

## License

MIT, see [LICENSE](LICENSE). The Yearbound name and logo are not covered by the license.

## About

Made by Yearbound (https://yearbound.org), a homeschool planner and records app that's free to use for one child.

Other free tools:

- [homeschool-transcript-maker](https://github.com/Year-bound/homeschool-transcript-maker)
- [homeschool-gpa-calculator](https://github.com/Year-bound/homeschool-gpa-calculator)
- [homeschool-schedule-template](https://github.com/Year-bound/homeschool-schedule-template)
- [homeschool-letter-of-intent](https://github.com/Year-bound/homeschool-letter-of-intent)
- [homeschool-laws](https://github.com/Year-bound/homeschool-laws)
