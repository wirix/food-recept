import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseGramsFromAmount, normalizeProductName } from "@/lib/utils";

const schema = z.object({
  ingredients: z.array(z.object({ name: z.string(), amount: z.string() })),
});

type ConsumeResult = {
  name: string;
  matched: boolean;
  deductedGrams?: number;
  removed?: boolean;
};

// POST /api/fridge/consume — { ingredients: {name, amount}[] }
// Списывает граммовку использованных продуктов из холодильника пользователя.
// Сопоставление "по смыслу" (без учёта регистра, частичное совпадение названия), списание —
// только если количество явно указано в граммах/кг (другие единицы пропускаются, чтобы не
// испортить остатки неверной конвертацией).
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }

  const userId = session.user.id;
  const fridgeItems = await prisma.fridgeProduct.findMany({
    where: { userId },
    include: { product: true },
  });

  const results: ConsumeResult[] = [];

  for (const ing of parsed.data.ingredients) {
    const ingName = normalizeProductName(ing.name);

    const match =
      fridgeItems.find((fi) => normalizeProductName(fi.product.name) === ingName) ??
      fridgeItems.find((fi) => {
        const productName = normalizeProductName(fi.product.name);
        return productName.length > 2 && (ingName.includes(productName) || productName.includes(ingName));
      });

    if (!match) {
      results.push({ name: ing.name, matched: false });
      continue;
    }

    const grams = parseGramsFromAmount(ing.amount);
    if (grams === null) {
      // Не граммы (штуки, ложки, щепотка...) — автоматически списать нельзя, пропускаем.
      results.push({ name: ing.name, matched: true });
      continue;
    }

    const newAmount = match.amount - grams;
    if (newAmount <= 0) {
      await prisma.fridgeProduct.delete({ where: { id: match.id } });
      results.push({ name: ing.name, matched: true, deductedGrams: match.amount, removed: true });
    } else {
      await prisma.fridgeProduct.update({ where: { id: match.id }, data: { amount: newAmount } });
      results.push({ name: ing.name, matched: true, deductedGrams: grams });
    }

    // Не даём списать у одного и того же продукта дважды за один вызов (на случай дублей в рецепте).
    match.amount = Math.max(0, newAmount);
  }

  return NextResponse.json({ results });
}
