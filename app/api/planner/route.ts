import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/planner — все запланированные блюда пользователя
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const plans = await prisma.mealPlan.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" }, // новее — сверху,
  });

  return NextResponse.json(plans);
}

const schema = z.object({
  date: z.string(),
  title: z.string().min(1),
  recipe: z.any(),
});

// POST /api/planner — сохранить рецепт в план на дату
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные данные" }, { status: 400 });
  }

  const userId = session.user.id;
  const day = new Date(parsed.data.date);
  const nextDay = new Date(day);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  // Не даём добавить один и тот же рецепт на одну и ту же дату дважды.
  const duplicate = await prisma.mealPlan.findFirst({
    where: {
      userId,
      title: parsed.data.title,
      date: { gte: day, lt: nextDay },
    },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: `«${parsed.data.title}» уже есть в плане на ${day.toLocaleDateString("ru-RU")}` },
      { status: 409 }
    );
  }

  const plan = await prisma.mealPlan.create({
    data: {
      userId,
      date: day,
      title: parsed.data.title,
      recipeJson: JSON.stringify(parsed.data.recipe),
    },
  });

  return NextResponse.json(plan);
}
