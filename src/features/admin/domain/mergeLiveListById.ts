/**
 * Merges a fresh first page into an existing list: prepends new rows and
 * updates rows that appear in both lists (matched by `id`).
 */
export function mergeLiveListById<T extends { id: string }>(
  existing: T[],
  freshFirstPage: T[]
): T[] {
  if (freshFirstPage.length === 0) return existing;

  const freshById = new Map(freshFirstPage.map((row) => [row.id, row]));
  const existingIds = new Set(existing.map((row) => row.id));
  const newRows = freshFirstPage.filter((row) => !existingIds.has(row.id));
  const updatedExisting = existing.map((row) => freshById.get(row.id) ?? row);

  return [...newRows, ...updatedExisting];
}
