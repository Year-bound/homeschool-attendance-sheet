// Input limits: long enough for any real name, short enough that the page layout holds them
// (each one also shrinks to a floor, then wraps). Typing past a limit just stops.
export const LIMITS = { name: 80, school: 80 } as const;
