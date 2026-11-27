"use client";

import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type Stats = {
  totalProducts: number;
  totals: { calories: number; protein: number; fat: number; carbs: number };
  byCategory: { category: string; calories: number; count: number; grams: number }[];
};

const COLORS = ["#e8590c", "#5c8a5c", "#3d7ea6", "#c9a227", "#a64dab", "#6b6b6b", "#c94d4d", "#4dab8c"];

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fridge/stats")
      .then((r) => r.json())
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold">Статистика холодильника</h1>
        <p className="text-muted-foreground">Распределение продуктов и общий КБЖУ.</p>

        {loading && <p className="mt-6 text-muted-foreground">Загрузка...</p>}

        {!loading && stats && stats.totalProducts === 0 && (
          <p className="mt-6 text-muted-foreground">
            Холодильник пуст — статистика появится, как только вы добавите продукты.
          </p>
        )}

        {!loading && stats && stats.totalProducts > 0 && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Калории по категориям</CardTitle>
                <CardDescription>Доля каждой категории в общей калорийности холодильника</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.byCategory}
                      dataKey="calories"
                      nameKey="category"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {stats.byCategory.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <RTooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Продукты по категориям</CardTitle>
                <CardDescription>Количество позиций в каждой категории</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} />
                    <RTooltip />
                    <Bar dataKey="count" fill="#5c8a5c" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Суммарное КБЖУ холодильника</CardTitle>
                <CardDescription>{stats.totalProducts} продуктов всего</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={[
                      { name: "Калории (ккал)", value: stats.totals.calories },
                      { name: "Белки (г)", value: stats.totals.protein },
                      { name: "Жиры (г)", value: stats.totals.fat },
                      { name: "Углеводы (г)", value: stats.totals.carbs },
                    ]}
                    margin={{ left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={120} />
                    <RTooltip />
                    <Bar dataKey="value" fill="#e8590c" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
