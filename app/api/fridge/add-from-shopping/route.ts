import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/utils";

const schema = z.object({
  shoppingItemId: z.string(),
  grams: z.number().positive("Укажите количество больше 0"),
});

// POST /api/fridge/add-from-shopping
// Берёт пункт из списка покупок, ищет соответствие в каталоге (регистронезависимо, нечёткое),
// и добавляет в холодильник. Если совпадения нет — создаёт свой продукт с 0 КБЖУ
// (пользователь сможет уточнить его значения на странице холодильника).
// Попутно отмечает пункт списка покупок как "куплено".
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Некорректные данные" }, { status: 400 });
  }

  const { shoppingItemId, grams } = parsed.data;
  const userId = session.user.id;

  // 1. Находим пункт списка покупок
  const shoppingItem = await prisma.shoppingListItem.findUnique({ where: { id: shoppingItemId } });
  if (!shoppingItem || shoppingItem.userId !== userId) {
    return NextResponse.json({ error: "Пункт списка покупок не найден" }, { status: 404 });
  }

  const targetName = normalizeProductName(shoppingItem.name);

  // 2. Ищем совпадение в каталоге (сначала точное, затем нечёткое)
  const allProducts = await prisma.product.findMany({
    where: { OR: [{ isCustom: false }, { ownerId: userId }] },
  });

  const catalogMatch =
    allProducts.find((p) => normalizeProductName(p.name) === targetName) ??
    allProducts.find((p) => {
      const n = normalizeProductName(p.name);
      return n.length > 2 && (targetName.includes(n) || n.includes(targetName));
    });

  let productId: string;
  let productName: string;
  let isNew = false;

  if (catalogMatch) {
    // Нашли в каталоге — используем его
    productId = catalogMatch.id;
    productName = catalogMatch.name;
  } else {
    // Не нашли — создаём свой продукт.
    // КБЖУ = 0 по всем полям, пользователь может отредактировать позже.
    // Выбираем эмодзи по категории-подсказке (специи → 🧂, остальное → 🥗).
    const isSpice = /соль|перец|паприка|куркума|кориандр|тмин|корица|карри|базилик|орегано|тимьян|розмарин|лавр|имбирь|мускат|гвоздик|шафран|зира|ваниль|укроп|петрушк|хмели|аджик|майоран|кардамон|анис/i.test(shoppingItem.name);
    const emoji = isSpice ? "🧂" : "🥗";
    const category = isSpice ? "Специи" : "Другое";

    const created = await prisma.product.create({
      data: {
        name: shoppingItem.name,
        emoji,
        category,
        calories: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        isCustom: true,
        ownerId: userId,
      },
    });
    productId = created.id;
    productName = created.name;
    isNew = true;
  }

  // 3. Добавляем / пополняем запись в холодильнике
  const fridgeEntry = await prisma.fridgeProduct.upsert({
    where: { userId_productId: { userId, productId } },
    update: { amount: { increment: grams } },
    create: { userId, productId, amount: grams },
    include: { product: true },
  });

  // 4. Отмечаем пункт списка покупок как купленное
  await prisma.shoppingListItem.update({
    where: { id: shoppingItemId },
    data: { checked: true },
  });

  return NextResponse.json({
    fridgeEntry,
    productName,
    grams,
    isNew,
  });
}
