/** Whole number from an input string, or null when it is empty or not a plain integer. */
export function parseCount(value: string): number | null {
  return /^\d+$/.test(value.trim()) ? Number(value.trim()) : null
}

/** "49.5" -> 4950. Null when it is not a price with at most 2 decimals. */
export function parsePriceCents(value: string): number | null {
  const v = value.trim()
  return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : null
}
