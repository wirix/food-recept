import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFullRecipe } from "@/lib/deepseek";

const schema = z.object({
  meal: z.object({ name: z.string(), description: z.string().optional() }),
  productIds: z.array(z.string()).min(1),
});

// POST /api/ai/recipe — { meal: {name, description}, productIds: string[] }
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
  }

  const fridgeItems = await prisma.fridgeProduct.findMany({
    where: { userId: session.user.id, productId: { in: parsed.data.productIds } },
    include: { product: true },
  });

  const productsForPrompt = fridgeItems.map((it) => ({
    name: it.product.name,
    amount: it.amount,
    calories: it.product.calories,
    protein: it.product.protein,
    fat: it.product.fat,
    carbs: it.product.carbs,
  }));

  try {
    const recipe = await getFullRecipe(parsed.data.meal, productsForPrompt);

    await prisma.recipeHistory.create({
      data: {
        userId: session.user.id,
        type: "recipe",
        requestJson: JSON.stringify(parsed.data),
        responseJson: JSON.stringify(recipe),
      },
    });

    return NextResponse.json({ recipe });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Не удалось получить рецепт от ИИ. Проверьте, что DeepSeek-сервер запущен." },
      { status: 502 }
    );
  }
}
