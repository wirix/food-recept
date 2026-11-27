import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/utils";

const schema = z.object({
  items: z.array(z.object({ name: z.string().min(1), amount: z.string().optional() })).min(1),
});

// POST /api/shopping-list/bulk — добавить несколько пунктов сразу (например, недостающие
// ингредиенты для конкретного блюда). Пропускает то, что уже есть в некупленном списке.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }

  const existing = await prisma.shoppingListItem.findMany({
    where: { userId: session.user.id, checked: false },
  });
  const existingNames = new Set(existing.map((e) => normalizeProductName(e.name)));

  const toCreate = parsed.data.items.filter((it) => !existingNames.has(normalizeProductName(it.name)));

  if (toCreate.length > 0) {
    await prisma.shoppingListItem.createMany({
      data: toCreate.map((it) => ({ userId: session.user.id, name: it.name, amount: it.amount || null })),
    });
  }

  return NextResponse.json({ added: toCreate.length, skipped: parsed.data.items.length - toCreate.length });
}
