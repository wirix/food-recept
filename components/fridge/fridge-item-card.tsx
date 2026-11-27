"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { MacroBadges } from "@/components/macro-badges";
import { round1 } from "@/lib/utils";

export type FridgeItem = {
  id: string;
  amount: number;
  product: {
    id: string;
    name: string;
    emoji: string;
    category: string;
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    isCustom: boolean;
  };
};

export function FridgeItemCard({
  item,
  onChanged,
}: {
  item: FridgeItem;
  onChanged: () => void;
}) {
  const [amount, setAmount] = useState(item.amount);
  const [saving, setSaving] = useState(false);

  const factor = amount / 100;
  const calories = round1(item.product.calories * factor);
  const protein = round1(item.product.protein * factor);
  const fat = round1(item.product.fat * factor);
  const carbs = round1(item.product.carbs * factor);

  async function saveAmount() {
    if (amount === item.amount || amount <= 0) return;
    setSaving(true);
    const res = await fetch(`/api/fridge/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error("Не удалось обновить количество");
      return;
    }
    onChanged();
  }

  async function remove() {
    const res = await fetch(`/api/fridge/${item.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Не удалось удалить продукт");
      return;
    }
    toast.success(`${item.product.name} удалён из холодильника`);
    onChanged();
  }

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-3 pt-5">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-default text-2xl">{item.product.emoji}</span>
            </TooltipTrigger>
            <TooltipContent>
              <p className="font-medium">{item.product.name}</p>
              <p>На 100г: {item.product.calories} ккал · Б{item.product.protein} Ж{item.product.fat} У{item.product.carbs}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <div className="min-w-0 flex-1 basis-40">
          <div className="flex items-center gap-2">
            <p className="truncate font-medium">{item.product.name}</p>
            {item.product.isCustom && (
              <Badge className="shrink-0">свой</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{item.product.category}</p>
        </div>

        <MacroBadges calories={calories} protein={protein} fat={fat} carbs={carbs} className="basis-full sm:basis-auto" />

        <div className="ml-auto flex items-center gap-1">
          <Input
            type="number"
            min={1}
            className="w-20"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            onBlur={saveAmount}
          />
          <span className="text-xs text-muted-foreground">г</span>
        </div>

        <Button size="icon" variant="ghost" aria-label="Удалить" onClick={remove} disabled={saving}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </CardContent>
    </Card>
  );
}
