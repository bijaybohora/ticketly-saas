/**
 * Vertical drop (px) for the seat at `index` in a row of `perRow` seats. Rows curve around the
 * stage or pitch: edge seats sit a little higher than the middle.
 */
export const seatCurveOffset = (index: number, perRow: number): number => Math.round(Math.pow(index - (perRow - 1) / 2, 2) * 0.9)
