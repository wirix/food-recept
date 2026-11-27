import Link from "next/link";
import { getServerSession } from "next-auth";
import { Refrigerator, ChefHat, BarChart3, CalendarDays, ShoppingCart } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sumMacros, round1 } from "@/lib/utils";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = session!.user.id;

  const fridgeItems = await prisma.fridgeProduct.findMany({
    where: { userId },
    include: { product: true },
  });

  const totals = sumMacros(fridgeItems.map((it) => ({ amount: it.amount, ...it.product })));
  const upcomingPlans = await prisma.mealPlan.findMany({
    where: { userId, date: { gte: new Date(new Date().toDateString()) } },
    orderBy: { date: "asc" },
    take: 3,
  });
  const shoppingToBuy = await prisma.shoppingListItem.count({ where: { userId, checked: false } });

  const cards = [
    { href: "/fridge", title: "Холодильник", desc: "Продукты и количество", icon: Refrigerator },
    { href: "/create-meal", title: "Готовим", desc: "Выбрать продукты и получить идеи блюд", icon: ChefHat },
    { href: "/shopping-list", title: "Список покупок", desc: "Что нужно докупить", icon: ShoppingCart },
    { href: "/stats", title: "Статистика", desc: "Графики КБЖУ по холодильнику", icon: BarChart3 },
    { href: "/planner", title: "План питания", desc: "Календарь сохранённых рецептов", icon: CalendarDays },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold">
          Привет{session?.user?.name ? `, ${session.user.name}` : ""} 👋
        </h1>
        <p className="mt-1 text-muted-foreground">Вот что сейчас в вашем холодильнике.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Продуктов" value={String(fridgeItems.length)} />
          <StatCard label="Калории" value={`${round1(totals.calories)} ккал`} />
          <StatCard label="Белки / Жиры" value={`${round1(totals.protein)} / ${round1(totals.fat)} г`} />
          <StatCard label="Углеводы" value={`${round1(totals.carbs)} г`} />
          <StatCard
            label="К покупке"
            value={shoppingToBuy > 0 ? `${shoppingToBuy} поз.` : "пусто"}
            href="/shopping-list"
          />
        </div>

        <h2 className="mt-10 font-display text-lg font-semibold">Куда дальше?</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {cards.map((c) => (
            <Link key={c.href} href={c.href}>
              <Card className="h-full transition-transform hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader>
                  <c.icon className="h-6 w-6 text-primary" />
                  <CardTitle className="mt-2 text-base">{c.title}</CardTitle>
                  <CardDescription>{c.desc}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>

        {upcomingPlans.length > 0 && (
          <>
            <h2 className="mt-10 font-display text-lg font-semibold">Ближайшие планы питания</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {upcomingPlans.map((p) => (
                <Card key={p.id}>
                  <CardHeader>
                    <CardDescription>{new Date(p.date).toLocaleDateString("ru-RU")}</CardDescription>
                    <CardTitle className="text-base">{p.title}</CardTitle>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </>
        )}

        {fridgeItems.length === 0 && (
          <div className="mt-10 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            Холодильник пуст. <Link href="/fridge" className="text-primary underline">Добавьте продукты</Link>, чтобы
            начать готовить.
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: string; href?: string }) {
  const content = (
    <Card className={href ? "h-full transition-transform hover:-translate-y-0.5 hover:shadow-md" : undefined}>
      <CardContent className="pt-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
