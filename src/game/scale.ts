/** Whole-number zoom keeps every art pixel the same size on screen. */
export const pixelScale = (w: number, h: number): number => Math.max(2, Math.round(Math.min(w / 420, h / 250)));
