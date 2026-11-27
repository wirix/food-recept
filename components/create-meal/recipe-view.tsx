"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Clock, Download, CalendarPlus, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MacroBadges } from "@/components/macro-badges";
import { ConsumeDialog } from "@/components/consume-dialog";
import { saveRecipeToPlan } from "@/lib/planner-client";
import type { CheckConsumeResult } from "@/lib/planner-client";
import type { FullRecipe } from "@/lib/deepseek";

export function RecipeView({
  recipe,
  onPlanSaved,
}: {
  recipe: FullRecipe;
  onPlanSaved?: () => void;
}) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [consumeOpen, setConsumeOpen] = useState(false);
  const [checkResult, setCheckResult] = useState<CheckConsumeResult | null>(null);

  async function saveToPlanner() {
    setSaving(true);
    const result = await saveRecipeToPlan(date, recipe);
    setSaving(false);
    if (!result.ok) { toast.error(result.error); return; }
    toast.success(`Рецепт добавлен в план на ${new Date(date).toLocaleDateString("ru-RU")}`);
    setCheckResult(result.checkResult);
    setConsumeOpen(true);
  }

  function exportTxt() {
    const lines = [
      recipe.title, "",
      `Время: ${recipe.timeMinutes} мин`,
      `КБЖУ: ${recipe.calories} ккал, Б${recipe.protein} г, Ж${recipe.fat} г, У${recipe.carbs} г`,
      "", "Ингредиенты:",
      ...recipe.ingredients.map((i) => `- ${i.name}: ${i.amount}`),
      "", "Приготовление:",
      ...recipe.steps.map((s, i) => `${i + 1}. ${s}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${recipe.title}.txt`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{recipe.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" /> {recipe.timeMinutes} мин
            </span>
            <MacroBadges calories={recipe.calories} protein={recipe.protein} fat={recipe.fat} carbs={recipe.carbs} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="mb-2 font-display font-semibold">Ингредиенты</h3>
            <ul className="space-y-1 text-sm">
              {recipe.ingredients.map((i, idx) => (
                <li key={idx} className="flex justify-between border-b border-dashed border-border py-1 last:border-0">
                  <span>{i.name}</span>
                  <span className="text-muted-foreground">{i.amount}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-display font-semibold">Приготовление</h3>
            <ol className="space-y-3 text-sm">
              {recipe.steps.map((s, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Дата</label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
              </div>
              <Button onClick={saveToPlanner} disabled={saving} variant="secondary">
                <CalendarPlus className="mr-1 h-4 w-4" /> {saving ? "Сохраняем..." : "В план питания"}
              </Button>
              <Button onClick={exportTxt} variant="outline">
                <Download className="mr-1 h-4 w-4" /> .txt
              </Button>
            </div>
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              После сохранения в план появится диалог — вы выберете, что списать с холодильника.
            </p>
          </div>
        </CardContent>
      </Card>

      {checkResult && (
        <ConsumeDialog
          open={consumeOpen}
          onOpenChange={setConsumeOpen}
          recipe={recipe}
          checkResult={checkResult}
          onDone={onPlanSaved}
        />
      )}
    </>
  );
}
