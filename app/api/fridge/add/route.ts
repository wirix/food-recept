import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const existingProductSchema = z.object({
  productId: z.string(),
  amount: z.number().positive(),
});

const newProductSchema = z.object({
  amount: z.number().positive(),
  newProduct: z.object({
    name: z.string().min(1),
    emoji: z.string().default("🥗"),
    category: z.string().min(1),
    calories: z.number().nonnegative(),
    protein: z.number().nonnegative(),
    fat: z.number().nonnegative(),
    carbs: z.number().nonnegative(),
  }),
});

// POST /api/fridge/add — добавить существующий продукт или создать новый и добавить
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const userId = session.user.id;

  let productId: string;
  let amount: number;

  if (body.newProduct) {
    const parsed = newProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
    }
    const product = await prisma.product.create({
      data: { ...parsed.data.newProduct, isCustom: true, ownerId: userId },
    });
    productId = product.id;
    amount = parsed.data.amount;
  } else {
    const parsed = existingProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
    }
    productId = parsed.data.productId;
    amount = parsed.data.amount;
  }

  const fridgeItem = await prisma.fridgeProduct.upsert({
    where: { userId_productId: { userId, productId } },
    update: { amount: { increment: amount } },
    create: { userId, productId, amount },
    include: { product: true },
  });

  return NextResponse.json(fridgeItem);
}
