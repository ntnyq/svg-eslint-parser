/**
 * Get the first element of an array.
 *
 * @param items - Array to get first element from
 * @returns First element, or `undefined` when the array is empty.
 */
export function first<T>(items: T[]): T {
  return items[0]
}

/**
 * Get the last element of an array.
 *
 * @param items - Array to get last element from
 * @returns Last element, or `undefined` when the array is empty.
 */
export function last<T>(items: T[]): T {
  return items[items.length - 1]
}
