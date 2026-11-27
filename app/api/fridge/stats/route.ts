import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sumMacros, round1 } from "@/lib/utils";

// GET /api/fridge/stats — суммарное КБЖУ и распределение по категориям
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const items = await prisma.fridgeProduct.findMany({
    where: { userId: session.user.id },
    include: { product: true },
  });

  const totals = sumMacros(items.map((it) => ({ amount: it.amount, ...it.product })));

  const byCategory: Record<string, { calories: number; count: number; grams: number }> = {};
  for (const it of items) {
    const cat = it.product.category;
    if (!byCategory[cat]) byCategory[cat] = { calories: 0, count: 0, grams: 0 };
    byCategory[cat].calories += (it.product.calories * it.amount) / 100;
    byCategory[cat].count += 1;
    byCategory[cat].grams += it.amount;
  }

  return NextResponse.json({
    totalProducts: items.length,
    totals: {
      calories: round1(totals.calories),
      protein: round1(totals.protein),
      fat: round1(totals.fat),
      carbs: round1(totals.carbs),
    },
    byCategory: Object.entries(byCategory).map(([category, v]) => ({
      category,
      calories: round1(v.calories),
      count: v.count,
      grams: round1(v.grams),
    })),
  });
}
