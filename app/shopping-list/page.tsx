"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus, Trash2, ShoppingCart, Info, ChevronDown, ChevronUp,
  Refrigerator, Check,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { COMMON_SPICES } from "@/lib/spices-list";

type ShoppingItem = {
  id: string;
  name: string;
  amount: string | null;
  checked: boolean;
  createdAt: string;
};

const CATEGORIES_FOR_ROW = [
  "Другое", "Мясо", "Рыба", "Молочное и яйца", "Крупы", "Бобовые",
  "Овощи", "Фрукты", "Орехи и семечки", "Бакалея", "Специи",
];
const CATEGORY_EMOJI_MAP: Record<string, string> = {
  "Мясо": "🥩", "Рыба": "🐟", "Молочное и яйца": "🥛", "Крупы": "🌾",
  "Бобовые": "🥗", "Овощи": "🥕", "Фрукты": "🍎",
  "Орехи и семечки": "🥜", "Бакалея": "🍶", "Специи": "🌿", "Другое": "🥗",
};

function parseGramsHint(amount: string | null): number {
  if (!amount) return 100;
  const kg = amount.match(/([\d.,]+)\s*(кг|kg)/i);
  if (kg) return Math.round(Number(kg[1].replace(",", ".")) * 1000);
  const g = amount.match(/([\d.,]+)\s*(г|гр)/i);
  if (g) return Math.round(Number(g[1].replace(",", ".")));
  return 100;
}

export default function ShoppingListPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [adding, setAdding] = useState(false);

  const [spicesOpen, setSpicesOpen] = useState(false);
  const [selectedSpices, setSelectedSpices] = useState<Set<string>>(new Set());
  const [addingSpices, setAddingSpices] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/shopping-list");
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function addItem() {
    if (!name.trim()) { toast.error("Введите название продукта"); return; }
    setAdding(true);
    const res = await fetch("/api/shopping-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), amount: amount.trim() || undefined }),
    });
    setAdding(false);
    if (!res.ok) { toast.error("Не удалось добавить"); return; }
    setName(""); setAmount("");
    load();
  }

  async function markOnly(id: string, checked: boolean) {
    await fetch(`/api/shopping-list/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checked }),
    });
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/shopping-list/${id}`, { method: "DELETE" });
    load();
  }

  async function clearChecked() {
    await fetch("/api/shopping-list?checked=true", { method: "DELETE" });
    load();
  }

  function toggleSpice(n: string) {
    setSelectedSpices((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n); else next.add(n);
      return next;
    });
  }

  async function addSpicesToList() {
    if (selectedSpices.size === 0) { toast.error("Выберите хотя бы одну специю"); return; }
    setAddingSpices(true);
    const res = await fetch("/api/shopping-list/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: Array.from(selectedSpices).map((n) => ({ name: n })) }),
    });
    const data = await res.json();
    setAddingSpices(false);
    if (!res.ok) { toast.error("Не удалось добавить специи"); return; }
    toast.success(`Добавлено: ${data.added}${data.skipped > 0 ? `, уже было: ${data.skipped}` : ""}`);
    setSelectedSpices(new Set());
    setSpicesOpen(false);
    load();
  }

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Список покупок</h1>
            <p className="text-sm text-muted-foreground">
              Нажмите на чекбокс некупленного продукта, чтобы задать граммовку и добавить в холодильник.
            </p>
          </div>
          {checked.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearChecked}>
              <Trash2 className="mr-1 h-4 w-4" /> Очистить купленное
            </Button>
          )}
        </div>

        {/* Форма добавления */}
        <Card>
          <CardContent className="pt-5 space-y-3">
            <p className="text-sm font-medium">Добавить вручную</p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[140px] flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">Название</Label>
                <Input
                  placeholder="Например, авокадо"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addItem()}
                />
              </div>
              <div className="w-32 space-y-1">
                <Label className="text-xs text-muted-foreground">Количество (необяз.)</Label>
                <Input
                  placeholder="2 шт / 300 г"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addItem()}
                />
              </div>
              <Button onClick={addItem} disabled={adding}>
                <Plus className="mr-1 h-4 w-4" /> Добавить
              </Button>
            </div>
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              При покупке вы укажете граммовку и категорию — продукт попадёт в холодильник.
            </p>
          </CardContent>
        </Card>

        {/* Секция специй */}
        <Card>
          <CardContent className="pt-4 pb-3">
            <button
              className="flex w-full items-center justify-between text-sm font-medium"
              onClick={() => setSpicesOpen((v) => !v)}
            >
              <span>🌿 Добавить специи в список покупок</span>
              {spicesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {spicesOpen && (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-muted-foreground">
                  Отметьте специи, которых у вас нет или которые заканчиваются:
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {COMMON_SPICES.map((spice) => (
                    <label
                      key={spice.name}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 text-xs transition-colors hover:bg-accent/40",
                        selectedSpices.has(spice.name) && "border-primary bg-primary/5 font-medium"
                      )}
                    >
                      <Checkbox
                        checked={selectedSpices.has(spice.name)}
                        onCheckedChange={() => toggleSpice(spice.name)}
                      />
                      <span>{spice.emoji}</span>
                      <span>{spice.name}</span>
                    </label>
                  ))}
                </div>
                {selectedSpices.size > 0 && (
                  <Button onClick={addSpicesToList} disabled={addingSpices} size="sm">
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    {addingSpices ? "Добавляем..." : `Добавить выбранные (${selectedSpices.size})`}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Список */}
        <div className="space-y-2">
          {loading && <p className="text-sm text-muted-foreground">Загрузка...</p>}

          {!loading && items.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              <ShoppingCart className="mx-auto mb-3 h-10 w-10 opacity-50" />
              Список пуст. Добавьте продукт вручную, через специи выше или кнопкой
              «В список покупок» на карточке блюда.
            </div>
          )}

          {unchecked.map((item) => (
            <ShoppingRow key={item.id} item={item} onMarkOnly={markOnly} onRemove={remove} onAdded={load} />
          ))}

          {checked.length > 0 && (
            <>
              <p className="pt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Куплено ({checked.length})
              </p>
              {checked.map((item) => (
                <ShoppingRow key={item.id} item={item} onMarkOnly={markOnly} onRemove={remove} onAdded={load} />
              ))}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

function ShoppingRow({
  item,
  onMarkOnly,
  onRemove,
  onAdded,
}: {
  item: ShoppingItem;
  onMarkOnly: (id: string, checked: boolean) => void;
  onRemove: (id: string) => void;
  onAdded: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [grams, setGrams] = useState(() => parseGramsHint(item.amount));
  const [category, setCategory] = useState("Другое");
  const [saving, setSaving] = useState(false);

  if (item.checked) {
    return (
      <Card className="opacity-60">
        <CardContent className="flex items-center gap-3 py-3">
          <Checkbox checked onCheckedChange={() => onMarkOnly(item.id, false)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium line-through">{item.name}</p>
            {item.amount && <p className="text-xs text-muted-foreground">{item.amount}</p>}
          </div>
          <Button size="icon" variant="ghost" onClick={() => onRemove(item.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  async function addToFridge() {
    if (!grams || grams <= 0) { toast.error("Укажите количество больше 0"); return; }
    setSaving(true);
    const res = await fetch(`/api/shopping-list/${item.id}/to-fridge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: grams,
        category,
        emoji: CATEGORY_EMOJI_MAP[category] ?? "🥗",
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { toast.error(data.error ?? "Не удалось добавить в холодильник"); return; }
    toast.success(
      `«${data.productName}» добавлен в холодильник (+${grams} г)${data.wasCustom ? " (создан как свой продукт)" : ""}`
    );
    setConfirmOpen(false);
    onAdded();
  }

  return (
    <Card className={confirmOpen ? "border-primary ring-1 ring-primary/30" : undefined}>
      <CardContent className="py-3 space-y-0">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={false}
            onCheckedChange={() => setConfirmOpen((v) => !v)}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.name}</p>
            {item.amount && <p className="text-xs text-muted-foreground">{item.amount}</p>}
          </div>
          {!confirmOpen && (
            <Button
              size="sm"
              variant="ghost"
              className="shrink-0 text-xs text-primary hover:text-primary"
              onClick={() => setConfirmOpen(true)}
            >
              <Refrigerator className="mr-1 h-3.5 w-3.5" /> В холодильник
            </Button>
          )}
          <Button size="icon" variant="ghost" onClick={() => onRemove(item.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>

        {confirmOpen && (
          <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3 space-y-3">
            <p className="text-xs font-medium">Укажите параметры перед добавлением в холодильник:</p>
            <div className="flex flex-wrap gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Граммы</Label>
                <Input
                  type="number"
                  min={1}
                  value={grams}
                  onChange={(e) => setGrams(Number(e.target.value))}
                  className="w-24"
                />
              </div>
              <div className="flex-1 min-w-[140px] space-y-1">
                <Label className="text-xs text-muted-foreground">Категория</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES_FOR_ROW.map((c) => (
                      <SelectItem key={c} value={c}>
                        {CATEGORY_EMOJI_MAP[c]} {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Если продукт не найден в каталоге — создастся как свой продукт (КБЖУ можно указать позже в холодильнике).
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={addToFridge} disabled={saving}>
                <Refrigerator className="mr-1 h-3.5 w-3.5" />
                {saving ? "Добавляем..." : "В холодильник"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => { onMarkOnly(item.id, true); setConfirmOpen(false); }}
              >
                <Check className="mr-1 h-3.5 w-3.5" /> Только отметить
              </Button>
              <Button size="sm" variant="ghost" disabled={saving} onClick={() => setConfirmOpen(false)}>
                Отмена
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
