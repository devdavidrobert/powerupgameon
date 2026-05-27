import type { Prize } from "@/types/prize";

type PrizeRow = Prize & Record<string, unknown>;

function readNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Ensures admin/public prize rows always have a stable id for dropdowns and API calls. */
export function normalizePrizeId(prize: PrizeRow, index: number): Prize {
  const id =
    readNonEmptyString(prize.id) ??
    readNonEmptyString(prize._firestore_id) ??
    (typeof prize.__name__ === "string"
      ? readNonEmptyString(prize.__name__.split("/").pop())
      : undefined);

  return {
    ...prize,
    id: id ?? `prize-${prize.order ?? index + 1}`,
    isRealPrize: prize.isRealPrize ?? true,
  };
}

export function normalizePrizeList(prizes: PrizeRow[]): Prize[] {
  return prizes.map((prize, index) => normalizePrizeId(prize, index));
}
