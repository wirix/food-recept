"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChefHat, LogOut, LayoutDashboard, Refrigerator, UtensilsCrossed, BarChart3, CalendarDays, ShoppingCart } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Главная", icon: LayoutDashboard },
  { href: "/fridge", label: "Холодильник", icon: Refrigerator },
  { href: "/create-meal", label: "Готовим", icon: UtensilsCrossed },
  { href: "/shopping-list", label: "Покупки", icon: ShoppingCart },
  { href: "/stats", label: "Статистика", icon: BarChart3 },
  { href: "/planner", label: "План питания", icon: CalendarDays },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2 font-display text-lg font-bold">
          <ChefHat className="h-6 w-6 text-primary" />
          AI-Шеф
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                pathname?.startsWith(l.href) && "bg-accent text-accent-foreground"
              )}
            >
              <l.icon className="h-4 w-4" />
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label="Выйти" onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 lg:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground",
              pathname?.startsWith(l.href) && "bg-accent text-accent-foreground"
            )}
          >
            <l.icon className="h-4 w-4" />
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
