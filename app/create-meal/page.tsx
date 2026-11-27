"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Sparkles, ArrowLeft, CalendarPlus, Shuffle, Heart, Flame, Info } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { ProductSelector } from "@/components/create-meal/product-selector";
import { MealSuggestionCard } from "@/components/create-meal/meal-suggestion-card";
import { RecipeView } from "@/components/create-meal/recipe-view";
import { CreateMealStepper } from "@/components/create-meal/stepper";
import { ConsumeDialog } from "@/components/consume-dialog";
import { saveRecipeToPlan } from "@/lib/planner-client";
import type { CheckConsumeResult } from "@/lib/planner-client";
import type { FridgeItem } from "@/components/fridge/fridge-item-card";
import type { MealSuggestion, FullRecipe } from "@/lib/deepseek";

type Step = "select" | "suggestions" | "recipe";
type AiAction = "suggestions" | "random" | "tasty" | "healthy" | null;

export default function CreateMealPage() {
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());

  // Какие productId на самом деле использовались для текущей выдачи блюд — это либо то, что
  // отметил пользователь чекбоксами, либо (для кнопок "случайное/вкусное/полезное") весь холодильник.
  const [activeProductIds, setActiveProductIds] = useState<string[]>([]);

  const [step, setStep] = useState<Step>("select");
  const [aiAction, setAiAction] = useState<AiAction>(null);
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [selectedMeals, setSelectedMeals] = useState<Set<number>>(new Set());
  const [recipe, setRecipe] = useState<FullRecipe | null>(null);
  const [loadingRecipeIdx, setLoadingRecipeIdx] = useState<number | null>(null);

  const [planDate, setPlanDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingPlan, setSavingPlan] = useState(false);
  const [consumeOpen, setConsumeOpen] = useState(false);
  const [consumeRecipe, setConsumeRecipe] = useState<FullRecipe | null>(null);
  const [consumeCheck, setConsumeCheck] = useState<CheckConsumeResult | null>(null);

  function loadFridge() {
    return fetch("/api/fridge")
      .then((r) => r.json())
      .then((data) => setItems(Array.isArray(data) ? data : []));
  }

  useEffect(() => {
    loadFridge().finally(() => setLoadingItems(false));
  }, []);

  function toggleProduct(productId: string) {
    setSelectedProducts((s) => {
      const next = new Set(s);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }

  function toggleMeal(idx: number) {
    setSelectedMeals((s) => {
      const next = new Set(s);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function getSuggestions() {
    if (selectedProducts.size === 0) {
      toast.error("Выберите хотя бы один продукт");
      return;
    }
    setAiAction("suggestions");
    const ids = Array.from(selectedProducts);
    const res = await fetch("/api/ai/meal-suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productIds: ids }),
    });
    const data = await res.json();
    setAiAction(null);
    if (!res.ok) {
      toast.error(data.error ?? "Не удалось получить предложения");
      return;
    }
    setActiveProductIds(ids);
    setSuggestions(data.suggestions);
    setSelectedMeals(new Set());
    setStep("suggestions");
  }

  /** Кнопки "Случайное" / "Самое вкусное" / "Самое полезное" — работают по всему холодильнику. */
  async function getSingleByCriteria(criteria: "random" | "tasty" | "healthy") {
    if (items.length === 0) {
      toast.error("В холодильнике нет продуктов");
      return;
    }
    setAiAction(criteria);
    const res = await fetch("/api/ai/single-meal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ criteria }),
    });
    const data = await res.json();
    setAiAction(null);
    if (!res.ok) {
      toast.error(data.error ?? "Не удалось получить блюдо");
      return;
    }
    setActiveProductIds(items.map((it) => it.product.id));
    setSuggestions([data.meal]);
    setSelectedMeals(new Set());
    setStep("suggestions");
  }

  async function fetchRecipeFor(meal: MealSuggestion): Promise<FullRecipe | null> {
    const res = await fetch("/api/ai/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        meal: { name: meal.name, description: meal.description },
        productIds: activeProductIds,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(`«${meal.name}»: ${data.error ?? "не удалось получить рецепт"}`);
      return null;
    }
    return data.recipe as FullRecipe;
  }

  // Важно: просмотр рецепта НИЧЕГО не списывает с холодильника — это просто предпросмотр.
  // Списание происходит только в момент сохранения в план питания (см. addSelectedToPlan
  // и RecipeView.saveToPlanner — оба используют lib/planner-client.ts).
  async function viewRecipe(meal: MealSuggestion, idx: number) {
    setLoadingRecipeIdx(idx);
    const r = await fetchRecipeFor(meal);
    setLoadingRecipeIdx(null);
    if (!r) return;
    setRecipe(r);
    setStep("recipe");
  }

  async function addSelectedToPlan() {
    if (selectedMeals.size === 0) { toast.error("Выберите хотя бы одно блюдо"); return; }
    setSavingPlan(true);
    let ok = 0;
    let lastR: FullRecipe | null = null;
    let lastCheck: CheckConsumeResult | null = null;

    for (const idx of selectedMeals) {
      const meal = suggestions[idx];
      const r = await fetchRecipeFor(meal);
      if (!r) continue;
      const result = await saveRecipeToPlan(planDate, r);
      if (result.ok) { ok++; lastR = r; lastCheck = result.checkResult; }
      else toast.error(`«${meal.name}»: ${result.error}`);
    }

    setSavingPlan(false);
    if (ok > 0) {
      toast.success(`${ok} блюд(о) добавлено в план на ${new Date(planDate).toLocaleDateString("ru-RU")}`);
      setSelectedMeals(new Set());
      if (lastR && lastCheck) {
        setConsumeRecipe(lastR);
        setConsumeCheck(lastCheck);
        setConsumeOpen(true);
      }
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 pb-28">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {step !== "select" && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setStep(step === "recipe" ? "suggestions" : "select")}
                aria-label="Назад"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold">Готовим</h1>
              <p className="text-muted-foreground">
                {step === "select" && "Выберите продукты, из которых хотите приготовить"}
                {step === "suggestions" && "Вот что предлагает ИИ-шеф — отметьте блюда галочкой, чтобы добавить в план"}
                {step === "recipe" && "Полный рецепт"}
              </p>
            </div>
          </div>
          <CreateMealStepper current={step} />
        </div>

        <div className="mt-6">
          {step === "select" && (
            <>
              {loadingItems && <p className="text-muted-foreground">Загрузка холодильника...</p>}
              {!loadingItems && items.length === 0 && (
                <p className="text-muted-foreground">
                  В холодильнике пока нет продуктов — сначала добавьте их на странице «Холодильник».
                </p>
              )}
              {!loadingItems && items.length > 0 && (
                <>
                  <ProductSelector items={items} selected={selectedProducts} onToggle={toggleProduct} />

                  <div className="mt-4">
                    <Button onClick={getSuggestions} disabled={aiAction !== null} size="lg" className="w-full sm:w-auto">
                      <Sparkles className="mr-1 h-4 w-4" />
                      {aiAction === "suggestions" ? "Спрашиваем у ИИ..." : "Предложить блюда из выбранного"}
                    </Button>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-xs text-muted-foreground">или быстрый выбор без галочек</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => getSingleByCriteria("random")} disabled={aiAction !== null}>
                      <Shuffle className="mr-1 h-4 w-4" />
                      {aiAction === "random" ? "Выбираем..." : "Выбрать случайное"}
                    </Button>
                    <Button variant="outline" onClick={() => getSingleByCriteria("tasty")} disabled={aiAction !== null}>
                      <Flame className="mr-1 h-4 w-4" />
                      {aiAction === "tasty" ? "Выбираем..." : "Самое вкусное"}
                    </Button>
                    <Button variant="outline" onClick={() => getSingleByCriteria("healthy")} disabled={aiAction !== null}>
                      <Heart className="mr-1 h-4 w-4" />
                      {aiAction === "healthy" ? "Выбираем..." : "Самое полезное"}
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Эти три кнопки используют весь холодильник целиком — ИИ сам решает, что использовать,
                    независимо от отметок выше.
                  </p>
                </>
              )}
            </>
          )}

          {step === "suggestions" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {suggestions.map((m, idx) => (
                <MealSuggestionCard
                  key={idx}
                  meal={m}
                  selected={selectedMeals.has(idx)}
                  onToggleSelected={() => toggleMeal(idx)}
                  onViewRecipe={() => viewRecipe(m, idx)}
                  loadingRecipe={loadingRecipeIdx === idx}
                />
              ))}
            </div>
          )}

          {step === "recipe" && recipe && <RecipeView recipe={recipe} onPlanSaved={loadFridge} />}
        </div>
      </main>

      {step === "suggestions" && selectedMeals.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur">
          <Card className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-none border-0 px-4 py-3 shadow-none">
            <CardContent className="flex flex-1 flex-wrap items-center gap-3 p-0">
              <span className="text-sm font-medium">Выбрано блюд: {selectedMeals.size}</span>
              <Input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                className="w-40"
              />
              <Button onClick={addSelectedToPlan} disabled={savingPlan}>
                <CalendarPlus className="mr-1 h-4 w-4" />
                {savingPlan ? "Добавляем..." : "Добавить в план"}
              </Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 cursor-help text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    При добавлении в план соответствующие продукты будут списаны с холодильника (только то,
                    что указано в граммах/кг).
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardContent>
          </Card>
        </div>
      )}

      {consumeRecipe && consumeCheck && (
        <ConsumeDialog
          open={consumeOpen}
          onOpenChange={setConsumeOpen}
          recipe={consumeRecipe}
          checkResult={consumeCheck}
          onDone={loadFridge}
        />
      )}
    </div>
  );
}
