/** Detect chunked Firestore image refs (`asset://{id}`). */
export function isAssetRef(value: string | null | undefined): boolean {
  const trimmed = value?.trim() ?? "";
  if (!trimmed.startsWith("asset://")) return false;
  const id = trimmed.slice("asset://".length);
  return id.length > 0 && !id.includes("/") && !id.includes(" ");
}

export function parseAssetId(value: string | null | undefined): string | null {
  if (!isAssetRef(value)) return null;
  return value!.trim().slice("asset://".length);
}
