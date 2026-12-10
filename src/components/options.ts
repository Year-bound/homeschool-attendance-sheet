import type { CountMode } from "../lib/types.ts";

export const COUNT_OPTIONS: { value: CountMode; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "hours", label: "Days and hours" },
];
