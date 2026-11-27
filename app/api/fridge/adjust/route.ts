import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  productId: z.string(),
  delta: z.number().refine((n) => n !== 0, "delta не может быть 0"),
});

// POST /api/fridge/adjust — изменить количество продукта в холодильнике на signed delta (граммы).
// + создаёт запись, если её ещё нет (для положительного delta).
// - удаляет запись, если итоговое количество <= 0.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
  }

  const { productId, delta } = parsed.data;
  const userId = session.user.id;

  const existing = await prisma.fridgeProduct.findUnique({
    where: { userId_productId: { userId, productId } },
  });

  if (!existing) {
    if (delta <= 0) {
      // Нечего вычитать у продукта, которого нет в холодильнике.
      return NextResponse.json({ productId, amount: 0, deleted: true });
    }
    const created = await prisma.fridgeProduct.create({
      data: { userId, productId, amount: delta },
      include: { product: true },
    });
    return NextResponse.json(created);
  }

  const newAmount = existing.amount + delta;

  if (newAmount <= 0) {
    await prisma.fridgeProduct.delete({ where: { id: existing.id } });
    return NextResponse.json({ productId, amount: 0, deleted: true });
  }

  const updated = await prisma.fridgeProduct.update({
    where: { id: existing.id },
    data: { amount: newAmount },
    include: { product: true },
  });
  return NextResponse.json(updated);
}
