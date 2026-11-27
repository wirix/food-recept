import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  checked: z.boolean().optional(),
  name: z.string().min(1).optional(),
  amount: z.string().optional(),
});

// PATCH /api/shopping-list/:id — просто отметить купленным / снять отметку (без авто-добавления в холодильник)
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const item = await prisma.shoppingListItem.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== session.user.id) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }

  const updated = await prisma.shoppingListItem.update({
    where: { id: params.id },
    data: parsed.data,
  });

  return NextResponse.json({ item: updated });
}

// DELETE /api/shopping-list/:id
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const item = await prisma.shoppingListItem.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== session.user.id) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  await prisma.shoppingListItem.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
