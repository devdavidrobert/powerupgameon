// src/types/prize.ts
export interface Prize {
  id: string;
  name: string;
  order: number;
  isRealPrize?: boolean; // ← Add this line (optional, defaults to true)
}