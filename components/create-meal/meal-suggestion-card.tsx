"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Clock, ChevronRight, Star, Loader2, ShoppingCart, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MacroBadges } from "@/components/macro-badges";
import type { MealSuggestion } from "@/lib/deepseek";

export function MealSuggestionCard({
  meal,
  selected,
  onToggleSelected,
  onViewRecipe,
  loadingRecipe,
}: {
  meal: MealSuggestion;
  selected: boolean;
  onToggleSelected: () => void;
  onViewRecipe: () => void;
  /** Идёт запрос полного рецепта именно для этой карточки */
  loadingRecipe?: boolean;
}) {
  const [addingToShoppingList, setAddingToShoppingList] = useState(false);
  const [addedToShoppingList, setAddedToShoppingList] = useState(false);

  async function addMissingToShoppingList() {
    setAddingToShoppingList(true);
    const res = await fetch("/api/shopping-list/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: meal.missingIngredients.map((name) => ({ name })) }),
    });
    setAddingToShoppingList(false);
    if (!res.ok) {
      toast.error("Не удалось добавить в список покупок");
      return;
    }
    setAddedToShoppingList(true);
    toast.success("Добавлено в список покупок");
  }

  return (
    <Card className={selected ? "border-primary ring-1 ring-primary" : undefined}>
      <CardHeader className="flex-row items-start gap-3">
        <Checkbox checked={selected} onCheckedChange={onToggleSelected} className="mt-1" aria-label="Выбрать блюдо" />
        <div className="flex-1">
          <CardTitle>{meal.name}</CardTitle>
          {meal.description && <CardDescription>{meal.description}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" /> {meal.timeMinutes} мин
          </span>
          <MacroBadges calories={meal.calories} protein={meal.protein} fat={meal.fat} carbs={meal.carbs} />
        </div>

        <div className="flex items-center gap-1" aria-label={`Уровень полезности: ${meal.healthScore} из 5`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={
                i < meal.healthScore
                  ? "h-4 w-4 fill-primary text-primary"
                  : "h-4 w-4 text-muted-foreground/30"
              }
            />
          ))}
          <span className="ml-1 text-xs text-muted-foreground">польза</span>
        </div>

        {meal.ingredients?.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Ингредиенты:</p>
            <p className="text-sm">{meal.ingredients.join(", ")}</p>
          </div>
        )}

        {meal.missingIngredients?.length > 0 && (
          <div className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-2">
            <div className="flex flex-wrap gap-1.5">
              {meal.missingIngredients.map((ing) => (
                <Badge key={ing} className="border-destructive/20 bg-destructive/10 text-destructive">
                  докупить: {ing}
                </Badge>
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={addMissingToShoppingList}
              disabled={addingToShoppingList || addedToShoppingList}
            >
              {addedToShoppingList ? (
                <>
                  <Check className="mr-1 h-3.5 w-3.5" /> В списке покупок
                </>
              ) : (
                <>
                  <ShoppingCart className="mr-1 h-3.5 w-3.5" />
                  {addingToShoppingList ? "Добавляем..." : "В список покупок"}
                </>
              )}
            </Button>
          </div>
        )}

        <Button variant="secondary" className="mt-auto" onClick={onViewRecipe} disabled={loadingRecipe}>
          Полный рецепт{" "}
          {loadingRecipe ? <Loader2 className="ml-1 h-4 w-4 animate-spin" /> : <ChevronRight className="ml-1 h-4 w-4" />}
        </Button>
      </CardContent>
    </Card>
  );
}
