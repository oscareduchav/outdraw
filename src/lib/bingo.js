/** True when any row, column or diagonal of a size×size board is fully marked. */
export function hasBingo(marked, size) {
  const on = (i) => marked.has(i)
  const range = Array.from({ length: size }, (_, i) => i)
  return (
    range.some((r) => range.every((c) => on(r * size + c))) ||
    range.some((c) => range.every((r) => on(r * size + c))) ||
    range.every((i) => on(i * size + i)) ||
    range.every((i) => on(i * size + (size - 1 - i)))
  )
}
