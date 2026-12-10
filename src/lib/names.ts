/** "Ada" from "Ada Example". */
export function firstName(legalName: string): string {
  return legalName.trim().split(/\s+/)[0] ?? "";
}

/** "Ada’s" (or "James’"), for headings. */
export function possessive(name: string): string {
  if (!name) return "Your";
  return /s$/i.test(name) ? `${name}’` : `${name}’s`;
}
