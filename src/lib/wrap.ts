import type { FontKey, Measure } from "./layout.ts";

/** Splits text into lines no wider than maxWidth. A single word wider than the column is hard-broken,
 *  after a hyphen when one fits. */
export function wrap(text: string, font: FontKey, size: number, maxWidth: number, measure: Measure): string[] {
  if (!text) return [""];
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/ +/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(candidate, font, size) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      let rest = word;
      while (measure(rest, font, size) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && measure(rest.slice(0, cut), font, size) > maxWidth) cut--;
        const hy = Math.max(rest.lastIndexOf("-", cut - 1), rest.lastIndexOf("‑", cut - 1));
        if (hy > 0) cut = hy + 1;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    out.push(line);
  }
  return out;
}
