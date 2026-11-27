const DEEPSEEK_URL = process.env.DEEPSEEK_URL || "http://localhost:9655/v1/chat/completions";
// Сколько ждать ответа от локального DeepSeek-сервера, прежде чем считать запрос подвисшим.
const REQUEST_TIMEOUT_MS = 60_000;

export type FridgeItemInput = {
  name: string;
  amount: number; // grams
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type MealSuggestion = {
  name: string;
  description: string;
  ingredients: string[];
  missingIngredients: string[];
  timeMinutes: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  /** 1–5, насколько блюдо "полезное" с точки зрения питания */
  healthScore: number;
};

export type FullRecipe = {
  title: string;
  ingredients: { name: string; amount: string }[];
  steps: string[];
  timeMinutes: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

/**
 * Чинит мойибаке в ответе (UTF-8, прочитанный как Latin1), если сервер вдруг отдаёт
 * битую кодировку. Срабатывает только если в тексте реально есть характерные "битые" символы —
 * для нормального ответа ничего не меняет.
 */
function fixEncoding(text: string): string {
  const suspiciousPattern = /[ÃÂÐÑâ€]/;
  if (!suspiciousPattern.test(text)) return text;

  try {
    const repaired = Buffer.from(text, "latin1").toString("utf8");
    const before = (text.match(/[ÃÂÐÑâ€]/g) || []).length;
    const after = (repaired.match(/[ÃÂÐÑâ€]/g) || []).length;
    if (after < before && !repaired.includes("\uFFFD")) {
      return repaired;
    }
  } catch {
    // оставляем как есть
  }
  return text;
}

/**
 * Зовём DeepSeek ровно так же, как в рабочем чат-виджете: одно user-сообщение (без role:"system"),
 * обычный JSON.stringify и заголовок "application/json" без явного charset.
 *
 * Плюс таймаут: если локальный сервер не ответил за REQUEST_TIMEOUT_MS — прерываем запрос
 * сами, с понятной ошибкой, а не висим бесконечно.
 */
async function callDeepSeek(userContent: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: userContent }],
        stream: false,
      }),
      signal: controller.signal,
    });
  } catch (e: any) {
    if (e?.name === "AbortError") {
      throw new Error(`DeepSeek не ответил за ${REQUEST_TIMEOUT_MS / 1000} секунд — сервер занят или подвис.`);
    }
    throw new Error(`Не удалось подключиться к DeepSeek (${DEEPSEEK_URL}): ${e?.message ?? e}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`DeepSeek сервер вернул ошибку ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";
  return fixEncoding(content);
}

function formatFridgeForPrompt(products: FridgeItemInput[]): string {
  return products
    .map((p) => `- ${p.name}: ${p.amount} г (на 100г — ${p.calories} ккал, Б${p.protein}/Ж${p.fat}/У${p.carbs})`)
    .join("\n");
}

// ---------------------------------------------------------------------------
// Текстовый парсинг ответа (вместо JSON) — извлекаем поля по понятным "Метка: значение"
// ---------------------------------------------------------------------------

/** Ищет "Метка: значение" в тексте (значение — до конца строки). */
function extractLine(text: string, label: string): string {
  const atLineStart = new RegExp(`^[ \\t]*\\d{0,2}[.\\)]?[ \\t]*${label}[ \\t]*:[ \\t]*(.+)$`, "im");
  const m1 = text.match(atLineStart);
  if (m1) return m1[1].trim();

  const anywhere = new RegExp(`${label}[ \\t]*:[ \\t]*(.+)`, "i");
  const m2 = text.match(anywhere);
  return m2 ? m2[1].trim() : "";
}

/** Вырезает кусок текста между двумя метками-заголовками (endLabel может быть null — тогда до конца). */
function extractSection(text: string, startLabel: string, endLabel: string | null): string {
  const startRe = new RegExp(`${startLabel}[ \\t]*:?[ \\t]*\\r?\\n?`, "i");
  const startMatch = text.match(startRe);
  if (!startMatch || startMatch.index === undefined) return "";

  const startIdx = startMatch.index + startMatch[0].length;
  let endIdx = text.length;

  if (endLabel) {
    const rest = text.slice(startIdx);
    const endMatch = rest.match(new RegExp(`${endLabel}[ \\t]*:?`, "i"));
    if (endMatch && endMatch.index !== undefined) endIdx = startIdx + endMatch.index;
  }

  return text.slice(startIdx, endIdx).trim();
}

function splitCommaList(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const m = raw.replace(",", ".").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
}

function parseMissing(raw: string): string[] {
  return !raw || /^(ничего|нет|-|—)\.?$/i.test(raw) ? [] : splitCommaList(raw);
}

function parseSingleDish(raw: string): MealSuggestion | null {
  const name = extractLine(raw, "Название");
  if (!name) return null; // модель ответила не в формате — пусть вызывающий код решит, повторять или нет

  const ingredients = splitCommaList(extractLine(raw, "Ингредиенты"));
  const missingIngredients = parseMissing(
    extractLine(raw, "Недостающее") || extractLine(raw, "Недостающие ингредиенты")
  );
  const kbzhu = extractLine(raw, "КБЖУ");

  return {
    name,
    description: missingIngredients.length > 0 ? `Нужно докупить: ${missingIngredients.join(", ")}.` : "",
    ingredients,
    missingIngredients,
    timeMinutes: parseNumber(extractLine(raw, "Время")),
    calories: parseNumber(kbzhu.match(/[\d.,]+\s*ккал/i)?.[0]),
    protein: parseNumber(kbzhu.match(/Б\s*[\d.,]+/i)?.[0]?.replace(/Б/i, "")),
    fat: parseNumber(kbzhu.match(/Ж\s*[\d.,]+/i)?.[0]?.replace(/Ж/i, "")),
    carbs: parseNumber(kbzhu.match(/У\s*[\d.,]+/i)?.[0]?.replace(/У/i, "")),
    healthScore: Math.min(5, Math.max(1, parseNumber(extractLine(raw, "Полезность")) || 3)),
  };
}

function parseFullRecipe(raw: string, fallbackTitle: string): FullRecipe {
  const kbzhu = extractLine(raw, "КБЖУ");

  const ingredientsSection = extractSection(raw, "Ингредиенты", "Шаги");
  const ingredients = ingredientsSection
    .split(/\r?\n/)
    .map((l) => l.replace(/^[ \t]*[-*•][ \t]*/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return { name: line, amount: "" };
      return { name: line.slice(0, idx).trim(), amount: line.slice(idx + 1).trim() };
    });

  const stepsSection = extractSection(raw, "Шаги", null);
  const steps = stepsSection
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^[ \t]*\d{1,2}[.\)][ \t]*/, "")
        .replace(/^[ \t]*[-*•][ \t]*/, "")
        .trim()
    )
    .filter(Boolean);

  return {
    title: extractLine(raw, "Название") || fallbackTitle,
    ingredients,
    steps,
    timeMinutes: parseNumber(extractLine(raw, "Время")),
    calories: parseNumber(kbzhu.match(/[\d.,]+\s*ккал/i)?.[0]),
    protein: parseNumber(kbzhu.match(/Б\s*[\d.,]+/i)?.[0]?.replace(/Б/i, "")),
    fat: parseNumber(kbzhu.match(/Ж\s*[\d.,]+/i)?.[0]?.replace(/Ж/i, "")),
    carbs: parseNumber(kbzhu.match(/У\s*[\d.,]+/i)?.[0]?.replace(/У/i, "")),
  };
}

// ---------------------------------------------------------------------------
// Публичные функции
// ---------------------------------------------------------------------------

const SINGLE_DISH_TEMPLATE = `Название: <название блюда>
Ингредиенты: <ингредиент1, ингредиент2, ингредиент3>
Время: <число> минут
КБЖУ: <число> ккал, Б<число> Ж<число> У<число>
Полезность: <число от 1 до 5>
Недостающее: <1-2 продукта через запятую, или слово "ничего">`;

/**
 * Промпт на ОДНО блюдо (не на 4 сразу) — короче, генерируется быстрее, меньше риск,
 * что локальный сервер не успеет/не справится с одним запросом на весь сразу набор блюд.
 * taskDescription — что именно попросить модель сделать (обычное предложение / случайное /
 * самое вкусное / самое полезное и т.д.), остальной формат общий для всех вариантов.
 */
function buildOneDishPrompt(products: FridgeItemInput[], taskDescription: string, strict: boolean): string {
  const base = `Ты — опытный шеф-повар и диетолог. У пользователя дома есть такие продукты:
${formatFridgeForPrompt(products)}

${taskDescription}
Не пиши никаких вступлений, пояснений или заключений — выведи только сам ответ, строго в формате ниже:

${SINGLE_DISH_TEMPLATE}

Правила:
- Каждое поле — на отдельной строке, в указанном порядке, без номера и без markdown.
- Текст — на русском языке.
- В поле "Ингредиенты" укажи именно те продукты, которые ты выбрал для этого блюда (не обязательно все продукты из списка пользователя).
- Если не хватает 1-2 ингредиентов — укажи их в "Недостающее". Если хватает всего — напиши "ничего".
- Без эмодзи, без любого текста кроме самого блюда в этом формате.`;

  if (!strict) return base;

  return `${base}

ВАЖНО: ответь СТРОГО по шаблону, начни сразу с "Название:" — без единого слова до этого.`;
}

function buildSingleDishPrompt(products: FridgeItemInput[], exclude: string[], strict: boolean): string {
  const excludeNote =
    exclude.length > 0 ? ` Это блюдо должно отличаться от уже предложенных: ${exclude.join(", ")}.` : "";
  return buildOneDishPrompt(
    products,
    `Предложи ОДНО блюдо, которое можно приготовить в основном из этих продуктов.${excludeNote}`,
    strict
  );
}

const CRITERIA_TASKS: Record<"random" | "tasty" | "healthy", string> = {
  random:
    "Выбери ОДНО блюдо на свой вкус из этих продуктов — пусть выбор будет неожиданным, не обязательно использовать все продукты сразу, ориентируйся на то, что было бы интересно попробовать.",
  tasty:
    "Выбери ОДНО блюдо, которое получится максимально вкусным и аппетитным из этих продуктов — приоритет вкусу и удовольствию от еды, даже если блюдо не самое полезное.",
  healthy:
    "Выбери ОДНО блюдо, максимально полезное и сбалансированное по КБЖУ из этих продуктов — приоритет пользе для здоровья и питательной ценности.",
};

/** Одно блюдо по конкретному критерию — для кнопок "Случайное" / "Самое вкусное" / "Самое полезное". */
export async function getSingleMealByCriteria(
  products: FridgeItemInput[],
  criteria: "random" | "tasty" | "healthy"
): Promise<MealSuggestion> {
  let lastRaw = "";
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      lastRaw = await callDeepSeek(buildOneDishPrompt(products, CRITERIA_TASKS[criteria], attempt > 0));
      const dish = parseSingleDish(lastRaw);
      if (dish) return dish;
      lastError = "модель ответила не в формате";
    } catch (e: any) {
      lastError = e?.message ?? String(e);
    }
  }

  const preview = lastRaw.slice(0, 200).replace(/\s+/g, " ");
  throw new Error(`Не удалось получить блюдо от ИИ (${lastError}). Ответ модели начинался так: «${preview}…»`);
}

/** Одно блюдо: до 2 попыток, с защитой и от сетевых ошибок, и от "не туда" формата. */
async function getSingleDish(products: FridgeItemInput[], exclude: string[]): Promise<MealSuggestion | null> {
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callDeepSeek(buildSingleDishPrompt(products, exclude, attempt > 0));
      const dish = parseSingleDish(raw);
      if (dish) return dish;
      lastError = `модель ответила не в формате: «${raw.slice(0, 120).replace(/\s+/g, " ")}…»`;
    } catch (e: any) {
      lastError = e?.message ?? String(e);
    }
  }

  console.error("[deepseek] не удалось получить блюдо:", lastError);
  return null;
}

/**
 * Просим 4 блюда ПО ОДНОМУ, последовательно (а не одним большим запросом) — это и быстрее
 * генерируется локальной моделью, и устойчивее: если одно из четырёх не получилось, остальные
 * всё равно отображаются, а не падает вся выдача.
 */
export async function getMealSuggestions(products: FridgeItemInput[]): Promise<MealSuggestion[]> {
  const dishes: MealSuggestion[] = [];

  for (let i = 0; i < 4; i++) {
    const dish = await getSingleDish(
      products,
      dishes.map((d) => d.name)
    );
    if (dish) dishes.push(dish);
  }

  if (dishes.length === 0) {
    throw new Error(
      "Не удалось получить ни одного блюда от ИИ. Проверьте консоль сервера (Next.js) — там должна быть причина последней ошибки от DeepSeek."
    );
  }

  return dishes;
}

function buildRecipePrompt(
  meal: { name: string; description?: string },
  products: FridgeItemInput[],
  strict: boolean
): string {
  const base = `Ты — опытный шеф-повар. Составь полный пошаговый рецепт для блюда "${meal.name}"${
    meal.description ? ` (${meal.description})` : ""
  }.

У пользователя дома есть такие продукты:
${formatFridgeForPrompt(products)}

Не пиши никаких вступлений или заключений — выведи только сам рецепт, строго в формате ниже:

Название: ${meal.name}
Время: <число> минут
КБЖУ: <число> ккал, Б<число> Ж<число> У<число>
Ингредиенты:
- <продукт 1>: <количество>
- <продукт 2>: <количество>
Шаги:
1. <первый шаг>
2. <второй шаг>

Правила по количеству ингредиентов (это важно):
- Указывай РЕАЛИСТИЧНЫЕ количества для одной порции, а не одно и то же число для всех продуктов.
  Ориентируйся на здравый смысл и реальные кулинарные пропорции, а не округляй всё до 100 г.
- Используй естественную для продукта единицу измерения: граммы для мяса/рыбы/круп/овощей весом,
  штуки для яиц/луковиц/зубчиков чеснока, чайные/столовые ложки для масла/специй/соусов, щепотку
  для соли/перца. Пример РАЗНООБРАЗНЫХ количеств в одном блюде (не копируй цифры буквально, это
  только пример формата):
  - Куриная грудка: 350 г
  - Лук: 1 средняя луковица
  - Чеснок: 2 зубчика
  - Растительное масло: 1 ст. ложка
  - Соль: щепотка
- Если продукт уже есть у пользователя в холодильнике — старайся не превышать то количество, что
  указано выше в его остатках (но если для блюда естественно нужно больше — допускается, это лишь
  ориентир, а не жёсткое ограничение).

Остальные правила:
- Текст — на русском языке.
- КБЖУ — итоговые приблизительные значения на одну порцию.
- В "Ингредиенты" — каждый продукт на отдельной строке, начиная с "-".
- В "Шаги" — каждый шаг на отдельной строке, с номером.
- Никакого markdown (без ** и #), без любого текста кроме самого рецепта.`;

  if (!strict) return base;

  return `${base}

ВАЖНО: в прошлый раз ты ответил не в этом формате. Сейчас ответь СТРОГО по шаблону выше, начни сразу с "Название:".`;
}

export async function getFullRecipe(
  meal: { name: string; description?: string },
  products: FridgeItemInput[]
): Promise<FullRecipe> {
  let lastRaw = "";
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      lastRaw = await callDeepSeek(buildRecipePrompt(meal, products, attempt > 0));
      const recipe = parseFullRecipe(lastRaw, meal.name);
      if (recipe.steps.length > 0) return recipe;
      lastError = "модель ответила не в формате (не нашли шагов рецепта)";
    } catch (e: any) {
      lastError = e?.message ?? String(e);
    }
  }

  const preview = lastRaw.slice(0, 200).replace(/\s+/g, " ");
  throw new Error(`Не удалось получить рецепт от ИИ (${lastError}). Ответ модели начинался так: «${preview}…»`);
}
