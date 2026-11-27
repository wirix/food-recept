import type { FullRecipe } from "@/lib/deepseek";

// Импортируем тип напрямую, чтобы не тянуть серверный код в клиент
export type CheckConsumeResult = {
  items: Array<{
    ingredientName: string;
    amount: string;
    gramsNeeded: number | null;
    productName: string | null;
    inFridge: number | null;
    canDeduct: boolean;
    willDeduct: number | null;
  }>;
  canFullyCook: boolean;
  missingNames: string[];
  availableForDeduct: number;
};

export type DeductedIngredient = { name: string; deductedGrams: number };

export type SaveToPlanResult =
  | { ok: true; checkResult: CheckConsumeResult }
  | { ok: false; error: string };

/** Сохраняет рецепт в план и возвращает результат проверки холодильника (без списания). */
export async function saveRecipeToPlan(date: string, recipe: FullRecipe): Promise<SaveToPlanResult> {
  const res = await fetch("/api/planner", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, title: recipe.title, recipe }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error ?? "Не удалось сохранить в план" };

  const checkRes = await fetch("/api/fridge/check-consume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients: recipe.ingredients }),
  });
  const checkResult: CheckConsumeResult = checkRes.ok
    ? await checkRes.json()
    : { items: [], canFullyCook: false, missingNames: [], availableForDeduct: 0 };

  return { ok: true, checkResult };
}

/** Реально списывает продукты с холодильника (вызывается после подтверждения пользователем). */
export async function doConsumeIngredients(
  ingredients: { name: string; amount: string }[]
): Promise<DeductedIngredient[]> {
  const res = await fetch("/api/fridge/consume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients }),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? [])
    .filter((x: any) => x.matched && x.deductedGrams)
    .map((x: any) => ({ name: x.name as string, deductedGrams: x.deductedGrams as number }));
}

/** Только проверяет холодильник без каких-либо изменений. */
export async function checkFridgeForRecipe(
  ingredients: { name: string; amount: string }[]
): Promise<CheckConsumeResult | null> {
  const res = await fetch("/api/fridge/check-consume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients }),
  });
  return res.ok ? res.json() : null;
}
