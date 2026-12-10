// Writes the attendance sheet PDF with pdf-lib: US Letter, one page, real selectable text.
// It uses the PDF standard fonts (Times and Helvetica), so no font files are bundled. Those fonts
// cover Latin text (WinAnsi); any other character is printed as "?" and reported in `missing`,
// so the page can warn before download.

import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { layoutAttendance, type FontKey, type Layout, type Measure } from "./layout.ts";
import type { AttendanceData } from "./types.ts";

export type Built = { layout: Layout; bytes: Uint8Array; missing: string[] };

const FACES: Record<FontKey, StandardFonts> = {
  serif: StandardFonts.TimesRoman,
  sans: StandardFonts.Helvetica,
  sansMedium: StandardFonts.HelveticaBold,
};

function hex(color: string) {
  const n = parseInt(color.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

type Face = { font: PDFFont; set: Set<number> };

/** The text with every character the font can't encode replaced by "?". */
export function printable(text: string, set: Set<number>): string {
  let out = "";
  for (const ch of text) out += set.has(ch.codePointAt(0)!) || /\s/u.test(ch) ? ch : "?";
  return out;
}

/** The distinct characters (in reading order) the fonts can't print. Whitespace is ignored. */
export function missingGlyphs(layout: Layout, faces: Record<FontKey, { set: Set<number> }>): string[] {
  const missing: string[] = [];
  for (const it of layout.items) {
    if (it.kind !== "text") continue;
    for (const ch of it.text) {
      if (/\s/u.test(ch)) continue;
      if (!faces[it.font].set.has(ch.codePointAt(0)!) && !missing.includes(ch)) missing.push(ch);
    }
  }
  return missing;
}

export async function buildAttendancePdf(data: AttendanceData): Promise<Built> {
  const doc = await PDFDocument.create();
  const faces = {} as Record<FontKey, Face>;
  for (const key of Object.keys(FACES) as FontKey[]) {
    const font = await doc.embedFont(FACES[key]);
    faces[key] = { font, set: new Set(font.getCharacterSet()) };
  }
  const measure: Measure = (text, font, size) => faces[font].font.widthOfTextAtSize(printable(text, faces[font].set), size);
  const layout = layoutAttendance(data, measure);

  const name = data.student.trim();
  doc.setTitle(printable(name ? `${name} · Attendance record` : "Attendance record", faces.sans.set));
  doc.setSubject("Parent-kept attendance record");
  doc.setCreator("homeschool-attendance-sheet");
  doc.setProducer("pdf-lib");

  const H = layout.height;
  const page = doc.addPage([layout.width, H]);
  for (const it of layout.items) {
    if (it.kind === "text") {
      if (!it.text) continue;
      const face = faces[it.font];
      page.drawText(printable(it.text, face.set), { x: it.x, y: H - it.y, size: it.size, font: face.font, color: hex(it.color) });
    } else if (it.kind === "line") {
      page.drawLine({
        start: { x: it.x1, y: H - it.y1 },
        end: { x: it.x2, y: H - it.y2 },
        thickness: it.width,
        color: hex(it.color),
        lineCap: 1,
      });
    } else {
      page.drawRectangle({
        x: it.x,
        y: H - it.y - it.h,
        width: it.w,
        height: it.h,
        color: it.fill ? hex(it.fill) : undefined,
        borderColor: it.stroke ? hex(it.stroke) : undefined,
        borderWidth: it.stroke ? (it.strokeWidth ?? 0.5) : 0,
      });
    }
  }
  const bytes = await doc.save();
  return { layout, bytes, missing: missingGlyphs(layout, faces) };
}
