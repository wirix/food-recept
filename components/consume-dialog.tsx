"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle, XCircle, AlertTriangle, Refrigerator } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { doConsumeIngredients } from "@/lib/planner-client";
import type { CheckConsumeResult } from "@/lib/planner-client";
import type { FullRecipe } from "@/lib/deepseek";

export function ConsumeDialog({
  open, onOpenChange, recipe, checkResult, onDone,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  recipe: FullRecipe;
  checkResult: CheckConsumeResult;
  onDone?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  const withGrams = checkResult.items.filter((i) => i.gramsNeeded !== null);
  const available = withGrams.filter((i) => i.canDeduct);
  const missing = withGrams.filter((i) => !i.canDeduct);

  async function consume(ingredientsOverride?: { name: string; amount: string }[]) {
    setLoading(true);
    const toDeduct = ingredientsOverride ?? recipe.ingredients;
    const deducted = await doConsumeIngredients(toDeduct);
    setLoading(false);
    if (deducted.length > 0) {
      toast.success(
        `Списано: ${deducted.map((d) => `${d.name} ${d.deductedGrams} г`).join(", ")}`,
        { duration: 5000 }
      );
    } else {
      toast("Нечего списать в граммах — холодильник не изменился.");
    }
    onOpenChange(false);
    onDone?.();
  }

  async function consumeAvailableOnly() {
    await consume(available.map((it) => ({ name: it.ingredientName, amount: it.amount })));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Refrigerator className="h-5 w-5 text-primary" />
            Списать продукты с холодильника?
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {checkResult.canFullyCook ? (
            <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/30 dark:text-green-400">
              <CheckCircle className="h-4 w-4 shrink-0" />
              Все ингредиенты есть в холодильнике — можно готовить!
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Не хватает:</strong> {checkResult.missingNames.join("; ")}.
                Вы всё равно можете списать то, что есть.
              </span>
            </div>
          )}

          <div className="divide-y divide-border rounded-lg border border-border text-sm">
            {checkResult.items.map((item, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-2">
                {item.gramsNeeded === null ? (
                  <span className="text-muted-foreground">•</span>
                ) : item.canDeduct ? (
                  <CheckCircle className="h-4 w-4 shrink-0 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <span className="flex-1 truncate">{item.ingredientName}</span>
                <span className="shrink-0 text-muted-foreground">{item.amount}</span>
                <span className={cn("shrink-0 text-xs",
                  item.gramsNeeded === null ? "text-muted-foreground"
                  : item.canDeduct ? "text-green-600"
                  : "text-destructive"
                )}>
                  {item.gramsNeeded === null ? "не граммы"
                    : item.productName === null ? "нет в холодильнике"
                    : item.canDeduct ? `есть ${item.inFridge} г`
                    : `только ${item.inFridge} г`}
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Продукты в штуках, ложках и щепотках не списываются автоматически.
          </p>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          {checkResult.canFullyCook ? (
            <Button onClick={() => consume()} disabled={loading}>
              {loading ? "Списываем..." : "✓ Списать всё"}
            </Button>
          ) : (
            <>
              {available.length > 0 && (
                <Button onClick={consumeAvailableOnly} disabled={loading} variant="secondary">
                  {loading ? "Списываем..." : `Списать доступное (${available.length} из ${withGrams.length})`}
                </Button>
              )}
              <Button onClick={() => consume()} disabled={loading} variant="outline"
                title="Спишет то, что есть в холодильнике, пропустит остальное">
                Списать всё равно
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={() => { onOpenChange(false); onDone?.(); }}>
            Не списывать
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
