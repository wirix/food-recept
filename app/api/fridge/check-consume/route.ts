import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseGramsFromAmount, normalizeProductName } from "@/lib/utils";

const schema = z.object({
  ingredients: z.array(z.object({ name: z.string(), amount: z.string() })),
});

export type CheckConsumeItem = {
  ingredientName: string;
  amount: string;
  gramsNeeded: number | null;
  productName: string | null;
  inFridge: number | null;
  canDeduct: boolean;
  willDeduct: number | null;
};

export type CheckConsumeResult = {
  items: CheckConsumeItem[];
  canFullyCook: boolean;
  missingNames: string[];
  availableForDeduct: number;
};

// POST /api/fridge/check-consume — проверяет БЕЗ списания
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });

  const userId = session.user.id;
  const fridgeItems = await prisma.fridgeProduct.findMany({
    where: { userId },
    include: { product: true },
  });

  const items: CheckConsumeItem[] = [];

  for (const ing of parsed.data.ingredients) {
    const ingName = normalizeProductName(ing.name);
    const gramsNeeded = parseGramsFromAmount(ing.amount);

    const match =
      fridgeItems.find((fi) => normalizeProductName(fi.product.name) === ingName) ??
      fridgeItems.find((fi) => {
        const n = normalizeProductName(fi.product.name);
        return n.length > 2 && (ingName.includes(n) || n.includes(ingName));
      });

    if (!match) {
      items.push({ ingredientName: ing.name, amount: ing.amount, gramsNeeded, productName: null, inFridge: null, canDeduct: false, willDeduct: null });
      continue;
    }

    if (gramsNeeded === null) {
      items.push({ ingredientName: ing.name, amount: ing.amount, gramsNeeded: null, productName: match.product.name, inFridge: match.amount, canDeduct: false, willDeduct: null });
      continue;
    }

    items.push({
      ingredientName: ing.name,
      amount: ing.amount,
      gramsNeeded,
      productName: match.product.name,
      inFridge: match.amount,
      canDeduct: match.amount >= gramsNeeded,
      willDeduct: Math.min(gramsNeeded, match.amount),
    });
  }

  const withGrams = items.filter((i) => i.gramsNeeded !== null);
  const missingNames = withGrams
    .filter((i) => !i.canDeduct)
    .map((i) => i.productName
      ? `${i.ingredientName} (нужно ${i.gramsNeeded} г, есть ${i.inFridge} г)`
      : `${i.ingredientName} (нет в холодильнике)`);

  return NextResponse.json({
    items,
    canFullyCook: withGrams.length > 0 && missingNames.length === 0,
    missingNames,
    availableForDeduct: items.filter((i) => i.willDeduct && i.willDeduct > 0).length,
  });
}
