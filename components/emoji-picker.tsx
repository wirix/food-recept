"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EMOJI_LIBRARY } from "@/lib/emoji-library";

export function EmojiPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return EMOJI_LIBRARY;
    const q = search.trim().toLowerCase();
    return EMOJI_LIBRARY.filter((e) => e.label.toLowerCase().includes(q));
  }, [search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="h-10 w-full justify-start gap-2">
          <span className="text-xl">{value || "🥗"}</span>
          <span className="text-sm text-muted-foreground">Выбрать иконку...</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-8 pl-8 text-sm"
            placeholder="Поиск по названию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="grid max-h-60 grid-cols-8 gap-1 overflow-y-auto scrollbar-thin">
          {filtered.map((opt) => (
            <button
              key={opt.emoji}
              type="button"
              title={opt.label}
              onClick={() => {
                onChange(opt.emoji);
                setOpen(false);
                setSearch("");
              }}
              className="flex h-8 w-8 items-center justify-center rounded-md text-lg transition-colors hover:bg-accent"
            >
              {opt.emoji}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="col-span-8 py-4 text-center text-xs text-muted-foreground">Ничего не найдено</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
