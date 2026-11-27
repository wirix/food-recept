import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const favorites = await prisma.favoriteRecipe.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(favorites);
}

const schema = z.object({
  title: z.string().min(1),
  recipe: z.any(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });

  const existing = await prisma.favoriteRecipe.findFirst({
    where: { userId: session.user.id, title: parsed.data.title },
  });
  if (existing) return NextResponse.json({ existing: true, favorite: existing });

  const favorite = await prisma.favoriteRecipe.create({
    data: {
      userId: session.user.id,
      title: parsed.data.title,
      recipeJson: JSON.stringify(parsed.data.recipe),
    },
  });
  return NextResponse.json({ existing: false, favorite });
}
