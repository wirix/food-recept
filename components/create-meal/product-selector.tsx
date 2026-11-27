"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { sumMacros, round1 } from "@/lib/utils";
import type { FridgeItem } from "@/components/fridge/fridge-item-card";

export function ProductSelector({
  items,
  selected,
  onToggle,
}: {
  items: FridgeItem[];
  selected: Set<string>;
  onToggle: (productId: string) => void;
}) {
  const selectedItems = items.filter((it) => selected.has(it.product.id));
  const totals = sumMacros(selectedItems.map((it) => ({ amount: it.amount, ...it.product })));
  const maxCalories = 1200;

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((it) => {
          const checked = selected.has(it.product.id);
          return (
            <label
              key={it.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/40 data-[checked=true]:border-primary data-[checked=true]:bg-primary/5"
              data-checked={checked}
            >
              <Checkbox checked={checked} onCheckedChange={() => onToggle(it.product.id)} />
              <span className="text-xl">{it.product.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{it.product.name}</p>
                <p className="text-xs text-muted-foreground">{it.amount} г · {it.product.category}</p>
              </div>
            </label>
          );
        })}
      </div>

      <Card>
        <CardContent className="space-y-2 pt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Выбрано продуктов</span>
            <span className="font-medium">{selectedItems.length}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Суммарно</span>
            <span className="font-medium">
              {round1(totals.calories)} ккал · Б{round1(totals.protein)} Ж{round1(totals.fat)} У{round1(totals.carbs)}
            </span>
          </div>
          <Progress value={Math.min(100, (totals.calories / maxCalories) * 100)} />
        </CardContent>
      </Card>
    </div>
  );
}
