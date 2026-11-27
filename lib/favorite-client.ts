import type { FullRecipe } from "@/lib/deepseek";

/**
 * Запрашивает у DeepSeek свежий рецепт любимого блюда на основе ТЕКУЩЕГО холодильника.
 * Вызывается через /api/ai/recipe (уже существующий роут), передавая все productId холодильника.
 */
export async function getFullRecipeFromFavorite(
  dishTitle: string,
  fridgeItems: Array<{ id: string; product: { id: string } }>
): Promise<FullRecipe> {
  const productIds = fridgeItems.map((it) => it.product.id);

  if (productIds.length === 0) {
    throw new Error("Холодильник пуст — добавьте продукты перед повторным приготовлением.");
  }

  const res = await fetch("/api/ai/recipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      meal: { name: dishTitle },
      productIds,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Не удалось получить рецепт от ИИ.");
  return data.recipe as FullRecipe;
}
