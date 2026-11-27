"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Refrigerator } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { AddProductDialog } from "@/components/fridge/add-product-dialog";
import { FridgeItemCard, type FridgeItem } from "@/components/fridge/fridge-item-card";

export default function FridgePage() {
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    const res = await fetch("/api/fridge");
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  // После первой загрузки последующие обновления (после +/- в диалоге) идут без мигания "Загрузка..."
  const refresh = useCallback(() => load({ silent: true }), [load]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Холодильник</h1>
            <p className="text-muted-foreground">
              {items.length > 0 ? `${items.length} продукт(ов) внутри` : "Пока пусто"}
            </p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Добавить продукт
          </Button>
        </div>

        <div className="mt-6 space-y-3">
          {loading && <p className="text-muted-foreground">Загрузка...</p>}

          {!loading && items.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              <Refrigerator className="mx-auto mb-3 h-10 w-10 opacity-50" />
              Холодильник пуст. Добавьте продукты из каталога или создайте свои.
            </div>
          )}

          {items.map((item) => (
            <FridgeItemCard key={item.id} item={item} onChanged={refresh} />
          ))}
        </div>
      </main>

      <AddProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onAdded={refresh}
        fridgeItems={items}
      />
    </div>
  );
}
