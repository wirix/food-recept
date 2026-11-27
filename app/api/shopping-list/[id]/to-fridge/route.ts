import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/utils";

const schema = z.object({
  amount: z.number().positive("Укажите количество больше 0"),
  category: z.string().default("Другое"),
  emoji: z.string().default("🥗"),
});

// POST /api/shopping-list/:id/to-fridge
// Добавляет купленный продукт в холодильник с граммовкой, заданной пользователем вручную.
// Сначала ищет совпадение в каталоге, если не находит — создаёт кастомный продукт.
// После добавления отмечает пункт списка покупок как купленный.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const item = await prisma.shoppingListItem.findUnique({ where: { id: params.id } });
  if (!item || item.userId !== session.user.id) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
  }

  const userId = session.user.id;
  const target = normalizeProductName(item.name);

  // Пробуем найти продукт в каталоге (общий или кастомный пользователя)
  const candidates = await prisma.product.findMany({
    where: { OR: [{ isCustom: false }, { ownerId: userId }] },
  });

  let productId: string;

  const exactMatch = candidates.find((p) => normalizeProductName(p.name) === target);
  const partialMatch =
    exactMatch ??
    candidates.find((p) => {
      const n = normalizeProductName(p.name);
      return n.length > 2 && (target.includes(n) || n.includes(target));
    });

  if (partialMatch) {
    productId = partialMatch.id;
  } else {
    // Не нашли в каталоге — создаём кастомный продукт.
    // КБЖУ оставляем нулевыми: пользователь может уточнить через страницу холодильника.
    const newProduct = await prisma.product.create({
      data: {
        name: item.name,
        emoji: parsed.data.emoji,
        category: parsed.data.category,
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        isCustom: true,
        ownerId: userId,
      },
    });
    productId = newProduct.id;
  }

  // Добавляем в холодильник (или увеличиваем количество, если уже есть)
  const fridgeEntry = await prisma.fridgeProduct.upsert({
    where: { userId_productId: { userId, productId } },
    update: { amount: { increment: parsed.data.amount } },
    create: { userId, productId, amount: parsed.data.amount },
    include: { product: true },
  });

  // Отмечаем пункт как купленный
  await prisma.shoppingListItem.update({
    where: { id: params.id },
    data: { checked: true },
  });

  return NextResponse.json({
    fridgeEntry,
    productName: fridgeEntry.product.name,
    wasCustom: !partialMatch,
  });
}
