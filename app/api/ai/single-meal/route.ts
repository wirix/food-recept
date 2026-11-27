import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSingleMealByCriteria } from "@/lib/deepseek";

const schema = z.object({ criteria: z.enum(["random", "tasty", "healthy"]) });

// POST /api/ai/single-meal — { criteria: "random" | "tasty" | "healthy" }
// В отличие от /api/ai/meal-suggestions, здесь не передаются productIds — ИИ сам выбирает,
// какие продукты из ВСЕГО холодильника пользователя использовать.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }

  const fridgeItems = await prisma.fridgeProduct.findMany({
    where: { userId: session.user.id },
    include: { product: true },
  });

  if (fridgeItems.length === 0) {
    return NextResponse.json({ error: "Холодильник пуст — сначала добавьте продукты" }, { status: 400 });
  }

  const productsForPrompt = fridgeItems.map((it) => ({
    name: it.product.name,
    amount: it.amount,
    calories: it.product.calories,
    protein: it.product.protein,
    fat: it.product.fat,
    carbs: it.product.carbs,
  }));

  try {
    const meal = await getSingleMealByCriteria(productsForPrompt, parsed.data.criteria);

    await prisma.recipeHistory.create({
      data: {
        userId: session.user.id,
        type: `single-${parsed.data.criteria}`,
        requestJson: JSON.stringify({ criteria: parsed.data.criteria }),
        responseJson: JSON.stringify(meal),
      },
    });

    return NextResponse.json({ meal });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Не удалось получить блюдо от ИИ" }, { status: 502 });
  }
}
