import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// DELETE /api/fridge/:id — удалить продукт из холодильника
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const item = await prisma.fridgeProduct.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== session.user.id) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  await prisma.fridgeProduct.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

const patchSchema = z.object({ amount: z.number().positive() });

// PATCH /api/fridge/:id — изменить количество (граммы)
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const item = await prisma.fridgeProduct.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== session.user.id) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректное количество" }, { status: 400 });
  }

  const updated = await prisma.fridgeProduct.update({
    where: { id: params.id },
    data: { amount: parsed.data.amount },
    include: { product: true },
  });

  return NextResponse.json(updated);
}
