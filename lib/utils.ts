import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Sum КБЖУ for a list of {amount (g per 100g basis), calories, protein, fat, carbs} */
export function sumMacros(
  items: { amount: number; calories: number; protein: number; fat: number; carbs: number }[]
) {
  return items.reduce(
    (acc, it) => {
      const factor = it.amount / 100;
      acc.calories += it.calories * factor;
      acc.protein += it.protein * factor;
      acc.fat += it.fat * factor;
      acc.carbs += it.carbs * factor;
      return acc;
    },
    { calories: 0, protein: 0, fat: 0, carbs: 0 }
  );
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

/**
 * Пытается вытащить граммы из строки количества рецепта (например, "350 г", "0.5 кг").
 * Возвращает null, если единица измерения не граммы/килограммы (штуки, ложки, щепотка и т.д.) —
 * такие количества безопасно автоматически списать из холодильника нельзя.
 */
export function parseGramsFromAmount(amount: string): number | null {
  const kg = amount.match(/([\d.,]+)\s*(кг|kg)/i);
  if (kg) return Number(kg[1].replace(",", ".")) * 1000;

  const g = amount.match(/([\d.,]+)\s*(г|гр|грамм)/i);
  if (g) return Number(g[1].replace(",", "."));

  return null;
}

/** Нормализует название продукта для нечёткого сравнения (регистр, пробелы по краям). */
export function normalizeProductName(name: string) {
  return name.toLocaleLowerCase("ru").trim();
}
