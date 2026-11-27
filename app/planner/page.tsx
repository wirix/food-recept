"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Trash2, Download, CalendarDays, ChevronRight, Heart, Loader2, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RecipeView } from "@/components/create-meal/recipe-view";
import { ConsumeDialog } from "@/components/consume-dialog";
import { checkFridgeForRecipe } from "@/lib/planner-client";
import { getFullRecipeFromFavorite } from "@/lib/favorite-client";
import type { FullRecipe } from "@/lib/deepseek";
import type { CheckConsumeResult } from "@/lib/planner-client";

type Plan = { id: string; date: string; title: string; recipeJson: string };
type Favorite = { id: string; title: string; recipeJson: string; createdAt: string };

export default function PlannerPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [openPlan, setOpenPlan] = useState<Plan | null>(null);

  // Повторное приготовление из избранного
  const [favModalOpen, setFavModalOpen] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [favSource, setFavSource] = useState<Favorite | null>(null);
  const [recookRecipe, setRecookRecipe] = useState<FullRecipe | null>(null);
  const [recookCheck, setRecookCheck] = useState<CheckConsumeResult | null>(null);
  const [consumeOpen, setConsumeOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [pr, fr] = await Promise.all([
      fetch("/api/planner").then((r) => r.json()).catch(() => []),
      fetch("/api/favorites").then((r) => r.json()).catch(() => []),
    ]);
    setPlans(Array.isArray(pr) ? pr : []);
    setFavorites(Array.isArray(fr) ? fr : []);
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function removePlan(id: string) {
    const res = await fetch(`/api/planner/${id}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Не удалось удалить запись"); return; }
    toast.success("Удалено из плана");
    loadAll();
  }

  async function toggleFavorite(plan: Plan) {
    const recipe: FullRecipe = JSON.parse(plan.recipeJson);
    const alreadyFav = favorites.some((f) => f.title === recipe.title);
    if (alreadyFav) {
      toast("Уже в избранном — откройте вкладку «Избранное»");
      return;
    }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: recipe.title, recipe }),
    });
    if (!res.ok) { toast.error("Ошибка"); return; }
    toast.success("Добавлено в избранное ❤️");
    loadAll();
  }

  async function removeFavorite(id: string) {
    await fetch(`/api/favorites/${id}`, { method: "DELETE" });
    toast.success("Удалено из избранного");
    loadAll();
  }

  async function openFavoriteRecook(fav: Favorite) {
    setFavSource(fav);
    setRecookRecipe(null);
    setRecookCheck(null);
    setFavModalOpen(true);
    setFavLoading(true);

    try {
      // Получаем текущий холодильник
      const fridgeRes = await fetch("/api/fridge");
      const fridgeItems = await fridgeRes.json();

      // Запрашиваем у ИИ свежий рецепт на основе ТЕКУЩЕГО холодильника
      const fresh = await getFullRecipeFromFavorite(JSON.parse(fav.recipeJson).title, fridgeItems);
      setRecookRecipe(fresh);

      // Проверяем, что есть, без списания
      const check = await checkFridgeForRecipe(fresh.ingredients);
      setRecookCheck(check);
    } catch (e: any) {
      toast.error(e?.message ?? "Не удалось получить рецепт");
      setFavModalOpen(false);
    } finally {
      setFavLoading(false);
    }
  }

  function exportAll() {
    const lines: string[] = ["План питания — AI-Шеф", ""];
    for (const p of plans) {
      const r: FullRecipe = JSON.parse(p.recipeJson);
      lines.push(`${new Date(p.date).toLocaleDateString("ru-RU")} — ${r.title}`);
      lines.push(`  ${r.calories} ккал · Б${r.protein} Ж${r.fat} У${r.carbs} · ${r.timeMinutes} мин`);
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "plan-pitaniya.txt"; a.click();
    URL.revokeObjectURL(url);
  }

  const openRecipe: FullRecipe | null = openPlan ? JSON.parse(openPlan.recipeJson) : null;
  const favTitles = new Set(favorites.map((f) => f.title));

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">План и избранное</h1>
            <p className="text-sm text-muted-foreground">
              Нажмите на карточку, чтобы открыть рецепт. ❤️ — добавить в избранное.
            </p>
          </div>
          {plans.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportAll}>
              <Download className="mr-1 h-4 w-4" /> Экспорт
            </Button>
          )}
        </div>

        <Tabs defaultValue="plan" className="mt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="plan">
              📅 План питания ({plans.length})
            </TabsTrigger>
            <TabsTrigger value="favorites">
              ❤️ Избранное ({favorites.length})
            </TabsTrigger>
          </TabsList>

          {/* === ПЛАН === */}
          <TabsContent value="plan">
            <div className="mt-4 space-y-3">
              {loading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
              {!loading && plans.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                  <CalendarDays className="mx-auto mb-3 h-10 w-10 opacity-50" />
                  План пуст. Сохраняйте рецепты со страницы «Готовим».
                </div>
              )}
              {plans.map((p) => {
                const r: FullRecipe = JSON.parse(p.recipeJson);
                const isFav = favTitles.has(r.title);
                return (
                  <Card key={p.id}
                    className="cursor-pointer transition-colors hover:bg-accent/40"
                    onClick={() => setOpenPlan(p)}
                  >
                    <CardHeader className="flex-row items-center justify-between pb-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">
                          {new Date(p.date).toLocaleDateString("ru-RU", {
                            weekday: "short", day: "numeric", month: "long",
                          })}
                        </p>
                        <CardTitle className="text-base truncate">{r.title}</CardTitle>
                      </div>
                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="icon" variant="ghost"
                          onClick={() => toggleFavorite(p)}
                          title={isFav ? "Уже в избранном" : "Добавить в избранное"}
                        >
                          <Heart className={`h-4 w-4 transition-colors ${isFav ? "fill-red-500 text-red-500" : "text-muted-foreground hover:text-red-400"}`} />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => removePlan(p.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 text-sm text-muted-foreground">
                      {r.calories} ккал · Б{r.protein} Ж{r.fat} У{r.carbs} · {r.timeMinutes} мин
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* === ИЗБРАННОЕ === */}
          <TabsContent value="favorites">
            <div className="mt-4 space-y-3">
              {!loading && favorites.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                  <Heart className="mx-auto mb-3 h-10 w-10 opacity-50" />
                  Избранных рецептов нет. Нажмите ❤️ на карточке в плане питания.
                </div>
              )}
              {favorites.map((fav) => {
                const r: FullRecipe = JSON.parse(fav.recipeJson);
                return (
                  <Card key={fav.id}
                    className="cursor-pointer transition-colors hover:bg-accent/40"
                    onClick={() => openFavoriteRecook(fav)}
                  >
                    <CardHeader className="flex-row items-center justify-between pb-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">Любимый рецепт</p>
                        <CardTitle className="text-base truncate">{r.title}</CardTitle>
                      </div>
                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" variant="ghost" className="text-xs text-primary gap-1"
                          onClick={() => openFavoriteRecook(fav)}>
                          <RefreshCw className="h-3.5 w-3.5" /> Приготовить снова
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => removeFavorite(fav.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 text-sm text-muted-foreground">
                      {r.calories} ккал · Б{r.protein} Ж{r.fat} У{r.carbs} · {r.timeMinutes} мин
                      <br />
                      <span className="text-xs">Нажмите — ИИ обновит рецепт под текущий холодильник</span>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Просмотр рецепта из плана */}
      <Dialog open={openPlan !== null} onOpenChange={(open) => !open && setOpenPlan(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {openPlan && new Date(openPlan.date).toLocaleDateString("ru-RU", {
                day: "numeric", month: "long", year: "numeric",
              })}
            </DialogTitle>
          </DialogHeader>
          {openRecipe && <RecipeView recipe={openRecipe} onPlanSaved={loadAll} />}
        </DialogContent>
      </Dialog>

      {/* Модал повторного приготовления из избранного */}
      <Dialog open={favModalOpen} onOpenChange={(v) => { if (!v) { setFavModalOpen(false); setRecookRecipe(null); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" />
              {favSource ? JSON.parse(favSource.recipeJson).title : ""} — приготовить снова
            </DialogTitle>
          </DialogHeader>

          {favLoading && (
            <div className="flex flex-col items-center gap-3 py-10 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-center">
                ИИ составляет свежий рецепт с учётом текущего холодильника...
              </p>
            </div>
          )}

          {!favLoading && recookRecipe && recookCheck && (
            <div className="space-y-4">
              {/* Баннер наличия продуктов */}
              <div className={`rounded-lg p-3 text-sm font-medium ${
                recookCheck.canFullyCook
                  ? "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
              }`}>
                {recookCheck.canFullyCook
                  ? "✅ Все ингредиенты есть в холодильнике — можно готовить!"
                  : `⚠️ Не хватает: ${recookCheck.missingNames.join("; ")}`}
              </div>

              <RecipeView
                recipe={recookRecipe}
                onPlanSaved={() => { setFavModalOpen(false); loadAll(); }}
              />

              <Button
                variant="outline"
                className="w-full"
                onClick={() => { setFavModalOpen(false); setConsumeOpen(true); }}
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Списать продукты с холодильника
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Диалог списания после повторного приготовления */}
      {recookRecipe && recookCheck && (
        <ConsumeDialog
          open={consumeOpen}
          onOpenChange={setConsumeOpen}
          recipe={recookRecipe}
          checkResult={recookCheck}
          onDone={loadAll}
        />
      )}
    </div>
  );
}
