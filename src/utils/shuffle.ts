/**
 * Fisher-Yates unbiased shuffle.
 * Does not mutate the input array.
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

/**
 * Restores items according to an ordered list of IDs, appending any newly added items at the end.
 */
export function restoreOrderByIds<T extends { id: string }>(
  items: readonly T[],
  originalOrderIds: readonly string[],
): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    map.set(item.id, item);
  }
  const restored: T[] = [];
  for (const id of originalOrderIds) {
    const found = map.get(id);
    if (found) {
      restored.push(found);
      map.delete(id);
    }
  }
  for (const remaining of map.values()) {
    restored.push(remaining);
  }
  return restored;
}
