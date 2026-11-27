import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/products?category=Мясо&maxCalories=300&search=кур
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const maxCalories = searchParams.get("maxCalories");
  const search = searchParams.get("search");

  // SQLite в Prisma не поддерживает mode: "insensitive" (это только для Postgres/Mongo),
  // а его собственный LIKE регистронезависим лишь для ASCII — кириллица "гречка" не находила
  // бы "Гречка". Поэтому фильтр по category/calories делаем на уровне БД, а текстовый поиск —
  // в JS через toLocaleLowerCase, который корректно работает с любым языком/регистром.
  const products = await prisma.product.findMany({
    where: {
      ...(category ? { category } : {}),
      ...(maxCalories ? { calories: { lte: Number(maxCalories) } } : {}),
      OR: [{ isCustom: false }, { ownerId: session.user.id }],
    },
    orderBy: { name: "asc" },
  });

  const filtered = search
    ? products.filter((p) => p.name.toLocaleLowerCase("ru").includes(search.toLocaleLowerCase("ru")))
    : products;

  return NextResponse.json(filtered);
}
