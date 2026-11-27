"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Search, Plus, Minus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { EmojiPicker } from "@/components/emoji-picker";
import type { FridgeItem } from "@/components/fridge/fridge-item-card";

type Product = {
  id: string;
  name: string;
  emoji: string;
  category: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

const CATEGORIES = [
  "Мясо",
  "Рыба",
  "Молочное и яйца",
  "Крупы",
  "Бобовые",
  "Овощи",
  "Фрукты",
  "Орехи и семечки",
  "Бакалея",
  "Другое",
];

const DEFAULT_AMOUNT = 100;

export function AddProductDialog({
  open,
  onOpenChange,
  onAdded,
  fridgeItems,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
  /** Текущее содержимое холодильника пользователя — нужно, чтобы показать "уже X г в холодильнике" */
  fridgeItems: FridgeItem[];
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, number | "">>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const [customForm, setCustomForm] = useState({
    name: "",
    emoji: "🥗",
    category: "Другое",
    calories: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
    amount: 100,
  });
  const [submittingCustom, setSubmittingCustom] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoadingCatalog(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .finally(() => setLoadingCatalog(false));
  }, [open, search]);

  // productId -> сколько граммов этого продукта уже лежит в холодильнике пользователя
  const currentAmountByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of fridgeItems) map.set(item.product.id, item.amount);
    return map;
  }, [fridgeItems]);

  function getAmountInput(productId: string) {
    const raw = amounts[productId];
    // Пустое поле -> по умолчанию 100 г, как и просили
    if (raw === "" || raw === undefined || Number.isNaN(raw as number)) return DEFAULT_AMOUNT;
    return Math.abs(Number(raw));
  }

  async function adjust(productId: string, sign: 1 | -1) {
    const amount = getAmountInput(productId);
    const delta = sign * amount;

    setPendingId(productId);
    const res = await fetch("/api/fridge/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, delta }),
    });
    setPendingId(null);

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      toast.error(j.error ?? "Не удалось обновить холодильник");
      return;
    }

    const data = await res.json();
    if (sign > 0) {
      toast.success(`+${amount} г добавлено`);
    } else if (data.deleted) {
      toast.success("Продукт убран из холодильника");
    } else {
      toast.success(`−${amount} г`);
    }
    onAdded();
  }

  async function addCustom() {
    if (!customForm.name.trim()) {
      toast.error("Введите название продукта");
      return;
    }
    setSubmittingCustom(true);
    const res = await fetch("/api/fridge/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: customForm.amount || DEFAULT_AMOUNT,
        newProduct: {
          name: customForm.name,
          emoji: customForm.emoji || "🥗",
          category: customForm.category,
          calories: customForm.calories,
          protein: customForm.protein,
          fat: customForm.fat,
          carbs: customForm.carbs,
        },
      }),
    });
    setSubmittingCustom(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      toast.error(j.error ?? "Не удалось создать продукт");
      return;
    }
    toast.success("Свой продукт добавлен");
    setCustomForm({ name: "", emoji: "🥗", category: "Другое", calories: 0, protein: 0, fat: 0, carbs: 0, amount: 100 });
    onAdded();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Добавить продукт</DialogTitle>
          <DialogDescription>Выберите продукт из каталога или создайте свой с указанием КБЖУ.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="catalog">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="catalog">Каталог</TabsTrigger>
            <TabsTrigger value="custom">Свой продукт</TabsTrigger>
          </TabsList>

          <TabsContent value="catalog">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Поиск продукта..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto scrollbar-thin">
              {loadingCatalog && <p className="text-sm text-muted-foreground">Загрузка...</p>}
              {!loadingCatalog && products.length === 0 && (
                <p className="text-sm text-muted-foreground">Ничего не найдено.</p>
              )}
              {products.map((p) => {
                const current = currentAmountByProductId.get(p.id) ?? 0;
                return (
                  <div key={p.id} className="flex items-center gap-2 rounded-lg border border-border p-2">
                    <span className="text-xl">{p.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.category} · {p.calories} ккал · Б{p.protein} Ж{p.fat} У{p.carbs} (на 100 г)
                      </p>
                      {current > 0 && (
                        <p className="text-xs font-semibold text-primary">Уже в холодильнике: {current} г</p>
                      )}
                    </div>
                    <Input
                      type="number"
                      min={1}
                      placeholder="100"
                      className="w-20"
                      value={amounts[p.id] ?? ""}
                      onChange={(e) =>
                        setAmounts((a) => ({
                          ...a,
                          [p.id]: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => adjust(p.id, -1)}
                      disabled={pendingId === p.id || current <= 0}
                      aria-label="Убрать"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={() => adjust(p.id, 1)}
                      disabled={pendingId === p.id}
                      aria-label="Добавить"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="custom">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Название</Label>
                <Input
                  value={customForm.name}
                  onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Например, Киноа"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Иконка</Label>
                <EmojiPicker value={customForm.emoji} onChange={(emoji) => setCustomForm((f) => ({ ...f, emoji }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Категория</Label>
                <Select
                  value={customForm.category}
                  onValueChange={(v) => setCustomForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <NumberField
                label="Граммы в холодильнике"
                value={customForm.amount}
                onChange={(v) => setCustomForm((f) => ({ ...f, amount: v }))}
              />
            </div>

            <div className="mt-4 rounded-lg border border-border p-3">
              <Label className="text-muted-foreground">КБЖУ на 100 г продукта</Label>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <NumberField
                  label="Калории"
                  value={customForm.calories}
                  onChange={(v) => setCustomForm((f) => ({ ...f, calories: v }))}
                />
                <NumberField
                  label="Белки, г"
                  value={customForm.protein}
                  onChange={(v) => setCustomForm((f) => ({ ...f, protein: v }))}
                />
                <NumberField
                  label="Жиры, г"
                  value={customForm.fat}
                  onChange={(v) => setCustomForm((f) => ({ ...f, fat: v }))}
                />
                <NumberField
                  label="Углеводы, г"
                  value={customForm.carbs}
                  onChange={(v) => setCustomForm((f) => ({ ...f, carbs: v }))}
                />
              </div>
            </div>

            <Button className="mt-4 w-full" onClick={addCustom} disabled={submittingCustom}>
              {submittingCustom ? "Добавляем..." : "Добавить в холодильник"}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type="number" min={0} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
