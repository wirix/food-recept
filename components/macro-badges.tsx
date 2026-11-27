import { cn } from "@/lib/utils";

type MacroBadgesProps = {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  className?: string;
};

const CHIP_BASE = "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums";

/**
 * Цветные "чипы" КБЖУ вместо одной плотной строки текста — каждый показатель
 * со своим цветом, чтобы калории/белки/жиры/углеводы было легко различить на глаз.
 */
export function MacroBadges({ calories, protein, fat, carbs, className }: MacroBadgesProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className={cn(CHIP_BASE, "bg-primary/10 text-primary")}>
        🔥 {calories} <span className="opacity-70">ккал</span>
      </span>
      <span className={cn(CHIP_BASE, "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300")}>
        Б <span className="opacity-70">{protein}</span>
      </span>
      <span className={cn(CHIP_BASE, "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300")}>
        Ж <span className="opacity-70">{fat}</span>
      </span>
      <span className={cn(CHIP_BASE, "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300")}>
        У <span className="opacity-70">{carbs}</span>
      </span>
    </div>
  );
}
