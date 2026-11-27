import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/shopping-list — список покупок текущего пользователя (некупленное сверху)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const items = await prisma.shoppingListItem.findMany({
    where: { userId: session.user.id },
    orderBy: [{ checked: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(items);
}

const schema = z.object({
  name: z.string().min(1, "Введите название"),
  amount: z.string().optional(),
});

// POST /api/shopping-list — добавить пункт вручную
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
  }

  const item = await prisma.shoppingListItem.create({
    data: { userId: session.user.id, name: parsed.data.name, amount: parsed.data.amount || null },
  });

  return NextResponse.json(item);
}

// DELETE /api/shopping-list?checked=true — очистить уже купленное одним кликом
export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get("checked") !== "true") {
    return NextResponse.json({ error: "Не указан параметр checked=true" }, { status: 400 });
  }

  const { count } = await prisma.shoppingListItem.deleteMany({
    where: { userId: session.user.id, checked: true },
  });

  return NextResponse.json({ removed: count });
}
