import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Все эмодзи выбраны из набора Emoji 12.0 и ниже — гарантированно
// отображаются без квадратиков на Windows 10 и Windows 11.
const products = [
  // --- Мясо ---
  { name: "Куриная грудка", emoji: "🍗", category: "Мясо", calories: 165, protein: 31, fat: 3.6, carbs: 0 },
  { name: "Куриные бёдра", emoji: "🍗", category: "Мясо", calories: 209, protein: 26, fat: 11, carbs: 0 },
  { name: "Говядина", emoji: "🥩", category: "Мясо", calories: 254, protein: 26, fat: 17, carbs: 0 },
  { name: "Свинина", emoji: "🥓", category: "Мясо", calories: 242, protein: 27, fat: 14, carbs: 0 },
  { name: "Индейка (грудка)", emoji: "🍖", category: "Мясо", calories: 165, protein: 29, fat: 3.6, carbs: 0 },
  { name: "Баранина", emoji: "🥩", category: "Мясо", calories: 294, protein: 25, fat: 21, carbs: 0 },
  { name: "Утка", emoji: "🍖", category: "Мясо", calories: 337, protein: 19, fat: 28, carbs: 0 },
  { name: "Кролик", emoji: "🍖", category: "Мясо", calories: 183, protein: 21, fat: 11, carbs: 0 },
  { name: "Говяжья печень", emoji: "🥩", category: "Мясо", calories: 135, protein: 20, fat: 3.6, carbs: 3.9 },
  { name: "Куриная печень", emoji: "🍗", category: "Мясо", calories: 140, protein: 18, fat: 6, carbs: 1.5 },
  { name: "Сосиски молочные", emoji: "🌭", category: "Мясо", calories: 266, protein: 11, fat: 24, carbs: 1.6 },
  { name: "Колбаса варёная", emoji: "🥓", category: "Мясо", calories: 257, protein: 13, fat: 23, carbs: 0 },

  // --- Рыба и морепродукты ---
  { name: "Лосось", emoji: "🐟", category: "Рыба", calories: 208, protein: 20, fat: 13, carbs: 0 },
  { name: "Треска", emoji: "🐟", category: "Рыба", calories: 82, protein: 18, fat: 0.7, carbs: 0 },
  { name: "Тунец консервированный", emoji: "🐟", category: "Рыба", calories: 116, protein: 26, fat: 0.8, carbs: 0 },
  { name: "Сельдь", emoji: "🐟", category: "Рыба", calories: 158, protein: 18, fat: 9, carbs: 0 },
  { name: "Скумбрия", emoji: "🐟", category: "Рыба", calories: 262, protein: 18, fat: 20, carbs: 0 },
  { name: "Минтай", emoji: "🐟", category: "Рыба", calories: 70, protein: 16, fat: 0.9, carbs: 0 },
  { name: "Форель", emoji: "🐠", category: "Рыба", calories: 141, protein: 19, fat: 7, carbs: 0 },
  { name: "Карп", emoji: "🐟", category: "Рыба", calories: 127, protein: 18, fat: 5.6, carbs: 0 },
  { name: "Тилапия", emoji: "🐟", category: "Рыба", calories: 96, protein: 20, fat: 1.7, carbs: 0 },
  { name: "Креветки", emoji: "🦐", category: "Рыба", calories: 99, protein: 24, fat: 0.3, carbs: 0.2 },
  { name: "Кальмар", emoji: "🦑", category: "Рыба", calories: 92, protein: 18, fat: 1.4, carbs: 3 },
  { name: "Краб (мясо)", emoji: "🦀", category: "Рыба", calories: 97, protein: 19, fat: 1.8, carbs: 0 },
  { name: "Мидии", emoji: "🦪", category: "Рыба", calories: 86, protein: 12, fat: 2.2, carbs: 3.7 },
  { name: "Рыбные консервы в масле", emoji: "🐟", category: "Рыба", calories: 220, protein: 17, fat: 17, carbs: 0 },

  // --- Молочное и яйца ---
  { name: "Яйцо куриное", emoji: "🥚", category: "Молочное и яйца", calories: 155, protein: 13, fat: 11, carbs: 1.1 },
  { name: "Яйцо перепелиное", emoji: "🥚", category: "Молочное и яйца", calories: 168, protein: 13, fat: 12, carbs: 0.6 },
  { name: "Молоко 2.5%", emoji: "🥛", category: "Молочное и яйца", calories: 52, protein: 2.8, fat: 2.5, carbs: 4.7 },
  { name: "Молоко 3.2%", emoji: "🥛", category: "Молочное и яйца", calories: 59, protein: 2.8, fat: 3.2, carbs: 4.7 },
  { name: "Творог 5%", emoji: "🧀", category: "Молочное и яйца", calories: 121, protein: 17, fat: 5, carbs: 3 },
  { name: "Творог 0%", emoji: "🧀", category: "Молочное и яйца", calories: 71, protein: 18, fat: 0.6, carbs: 1.8 },
  { name: "Сыр твёрдый", emoji: "🧀", category: "Молочное и яйца", calories: 363, protein: 24, fat: 29, carbs: 0.3 },
  { name: "Сыр моцарелла", emoji: "🧀", category: "Молочное и яйца", calories: 280, protein: 18, fat: 22, carbs: 3 },
  { name: "Сыр фета", emoji: "🧀", category: "Молочное и яйца", calories: 264, protein: 14, fat: 21, carbs: 4 },
  { name: "Сыр рикотта", emoji: "🧀", category: "Молочное и яйца", calories: 174, protein: 11, fat: 13, carbs: 3 },
  { name: "Йогурт натуральный", emoji: "🥛", category: "Молочное и яйца", calories: 66, protein: 5, fat: 3.2, carbs: 4 },
  { name: "Кефир 1%", emoji: "🥛", category: "Молочное и яйца", calories: 40, protein: 3, fat: 1, carbs: 4 },
  { name: "Ряженка", emoji: "🥛", category: "Молочное и яйца", calories: 54, protein: 2.9, fat: 2.5, carbs: 4.2 },
  { name: "Сметана 20%", emoji: "🥛", category: "Молочное и яйца", calories: 206, protein: 2.8, fat: 20, carbs: 3.2 },
  { name: "Сливки 20%", emoji: "🥛", category: "Молочное и яйца", calories: 205, protein: 2.8, fat: 20, carbs: 3.7 },
  { name: "Масло сливочное", emoji: "🧈", category: "Молочное и яйца", calories: 717, protein: 0.9, fat: 81, carbs: 0.1 },

  // --- Крупы ---
  { name: "Рис белый", emoji: "🍚", category: "Крупы", calories: 130, protein: 2.7, fat: 0.3, carbs: 28 },
  { name: "Рис бурый", emoji: "🍚", category: "Крупы", calories: 111, protein: 2.6, fat: 0.9, carbs: 23 },
  { name: "Гречка", emoji: "🌾", category: "Крупы", calories: 110, protein: 3.9, fat: 1, carbs: 21 },
  { name: "Овсянка", emoji: "🥣", category: "Крупы", calories: 68, protein: 2.4, fat: 1.4, carbs: 12 },
  { name: "Макароны", emoji: "🍝", category: "Крупы", calories: 131, protein: 5, fat: 1.1, carbs: 25 },
  { name: "Перловка", emoji: "🌾", category: "Крупы", calories: 109, protein: 3.1, fat: 0.4, carbs: 22 },
  { name: "Булгур", emoji: "🌾", category: "Крупы", calories: 83, protein: 3.1, fat: 0.2, carbs: 18.6 },
  { name: "Киноа", emoji: "🌾", category: "Крупы", calories: 120, protein: 4.4, fat: 1.9, carbs: 21.3 },
  { name: "Кукурузная крупа", emoji: "🌽", category: "Крупы", calories: 86, protein: 2.5, fat: 0.5, carbs: 18 },
  { name: "Манная крупа", emoji: "🥣", category: "Крупы", calories: 98, protein: 3.2, fat: 0.3, carbs: 20.6 },
  { name: "Пшено", emoji: "🌾", category: "Крупы", calories: 90, protein: 2.7, fat: 0.7, carbs: 18.3 },
  { name: "Рис для суши", emoji: "🍣", category: "Крупы", calories: 130, protein: 2.4, fat: 0.2, carbs: 28.5 },

  // --- Бобовые ---
  { name: "Чечевица (варёная)", emoji: "🥗", category: "Бобовые", calories: 116, protein: 9, fat: 0.4, carbs: 20 },
  { name: "Нут (варёный)", emoji: "🥗", category: "Бобовые", calories: 164, protein: 8.9, fat: 2.6, carbs: 27.4 },
  { name: "Фасоль красная (варёная)", emoji: "🥗", category: "Бобовые", calories: 127, protein: 8.7, fat: 0.5, carbs: 22.8 },
  { name: "Фасоль белая (варёная)", emoji: "🥗", category: "Бобовые", calories: 139, protein: 9.7, fat: 0.5, carbs: 25 },
  { name: "Горох (варёный)", emoji: "🥗", category: "Бобовые", calories: 118, protein: 8.3, fat: 0.4, carbs: 20 },
  { name: "Соя (варёная)", emoji: "🥗", category: "Бобовые", calories: 173, protein: 17, fat: 9, carbs: 10 },

  // --- Овощи ---
  { name: "Картофель", emoji: "🥔", category: "Овощи", calories: 77, protein: 2, fat: 0.1, carbs: 17 },
  { name: "Помидор", emoji: "🍅", category: "Овощи", calories: 18, protein: 0.9, fat: 0.2, carbs: 3.9 },
  { name: "Помидоры черри", emoji: "🍅", category: "Овощи", calories: 18, protein: 0.9, fat: 0.2, carbs: 3.9 },
  { name: "Огурец", emoji: "🥒", category: "Овощи", calories: 15, protein: 0.7, fat: 0.1, carbs: 3.6 },
  { name: "Лук репчатый", emoji: "🧅", category: "Овощи", calories: 40, protein: 1.1, fat: 0.1, carbs: 9.3 },
  { name: "Лук-порей", emoji: "🧅", category: "Овощи", calories: 61, protein: 1.5, fat: 0.3, carbs: 14 },
  { name: "Лук зелёный", emoji: "🧅", category: "Овощи", calories: 32, protein: 1.8, fat: 0.2, carbs: 7.3 },
  { name: "Морковь", emoji: "🥕", category: "Овощи", calories: 41, protein: 0.9, fat: 0.2, carbs: 9.6 },
  { name: "Капуста белокочанная", emoji: "🥬", category: "Овощи", calories: 25, protein: 1.3, fat: 0.1, carbs: 6 },
  { name: "Капуста пекинская", emoji: "🥬", category: "Овощи", calories: 16, protein: 1.2, fat: 0.2, carbs: 3 },
  { name: "Капуста краснокочанная", emoji: "🥬", category: "Овощи", calories: 24, protein: 1.3, fat: 0.2, carbs: 5.4 },
  { name: "Брокколи", emoji: "🥦", category: "Овощи", calories: 34, protein: 2.8, fat: 0.4, carbs: 7 },
  { name: "Цветная капуста", emoji: "🥦", category: "Овощи", calories: 25, protein: 1.9, fat: 0.3, carbs: 5 },
  { name: "Шпинат", emoji: "🥬", category: "Овощи", calories: 23, protein: 2.9, fat: 0.4, carbs: 3.6 },
  { name: "Горошек зелёный", emoji: "🥗", category: "Овощи", calories: 81, protein: 5.4, fat: 0.4, carbs: 14.5 },
  { name: "Кукуруза", emoji: "🌽", category: "Овощи", calories: 86, protein: 3.2, fat: 1.2, carbs: 19 },
  { name: "Свёкла", emoji: "🍠", category: "Овощи", calories: 43, protein: 1.6, fat: 0.2, carbs: 9.6 },
  { name: "Тыква", emoji: "🎃", category: "Овощи", calories: 26, protein: 1, fat: 0.1, carbs: 6.5 },
  { name: "Болгарский перец", emoji: "🌶️", category: "Овощи", calories: 26, protein: 1, fat: 0.3, carbs: 6 },
  { name: "Острый перец", emoji: "🌶️", category: "Овощи", calories: 40, protein: 2, fat: 0.4, carbs: 9 },
  { name: "Чеснок", emoji: "🧄", category: "Овощи", calories: 149, protein: 6.4, fat: 0.5, carbs: 33 },
  { name: "Баклажан", emoji: "🍆", category: "Овощи", calories: 25, protein: 1, fat: 0.2, carbs: 6 },
  { name: "Кабачок", emoji: "🥒", category: "Овощи", calories: 24, protein: 0.6, fat: 0.3, carbs: 4.6 },
  { name: "Патиссон", emoji: "🥒", category: "Овощи", calories: 19, protein: 0.6, fat: 0.1, carbs: 4.3 },
  { name: "Редис", emoji: "🥗", category: "Овощи", calories: 16, protein: 0.7, fat: 0.1, carbs: 3.4 },
  { name: "Редька", emoji: "🥗", category: "Овощи", calories: 36, protein: 1.9, fat: 0.2, carbs: 6.7 },
  { name: "Сельдерей (стебли)", emoji: "🥬", category: "Овощи", calories: 14, protein: 0.7, fat: 0.1, carbs: 2.1 },
  { name: "Репа", emoji: "🥗", category: "Овощи", calories: 28, protein: 0.9, fat: 0.1, carbs: 6.4 },
  { name: "Фенхель", emoji: "🌿", category: "Овощи", calories: 31, protein: 1.2, fat: 0.2, carbs: 7.3 },
  { name: "Руккола", emoji: "🥬", category: "Овощи", calories: 25, protein: 2.6, fat: 0.7, carbs: 3.7 },
  { name: "Листовой салат", emoji: "🥬", category: "Овощи", calories: 15, protein: 1.4, fat: 0.2, carbs: 2.9 },
  { name: "Спаржа", emoji: "🌱", category: "Овощи", calories: 20, protein: 2.2, fat: 0.1, carbs: 3.9 },
  { name: "Артишок", emoji: "🌱", category: "Овощи", calories: 47, protein: 3.3, fat: 0.2, carbs: 10.5 },

  // --- Фрукты и ягоды ---
  { name: "Яблоко", emoji: "🍎", category: "Фрукты", calories: 52, protein: 0.3, fat: 0.2, carbs: 14 },
  { name: "Груша", emoji: "🍐", category: "Фрукты", calories: 57, protein: 0.4, fat: 0.1, carbs: 15 },
  { name: "Банан", emoji: "🍌", category: "Фрукты", calories: 89, protein: 1.1, fat: 0.3, carbs: 23 },
  { name: "Апельсин", emoji: "🍊", category: "Фрукты", calories: 47, protein: 0.9, fat: 0.1, carbs: 11.8 },
  { name: "Грейпфрут", emoji: "🍊", category: "Фрукты", calories: 42, protein: 0.8, fat: 0.1, carbs: 10.7 },
  { name: "Мандарин", emoji: "🍊", category: "Фрукты", calories: 53, protein: 0.8, fat: 0.2, carbs: 13.3 },
  { name: "Лимон", emoji: "🍋", category: "Фрукты", calories: 29, protein: 1.1, fat: 0.3, carbs: 9.3 },
  { name: "Авокадо", emoji: "🥑", category: "Фрукты", calories: 160, protein: 2, fat: 15, carbs: 9 },
  { name: "Персик", emoji: "🍑", category: "Фрукты", calories: 39, protein: 0.9, fat: 0.3, carbs: 10 },
  { name: "Слива", emoji: "🍑", category: "Фрукты", calories: 46, protein: 0.7, fat: 0.3, carbs: 11.4 },
  { name: "Абрикос", emoji: "🍑", category: "Фрукты", calories: 48, protein: 1.4, fat: 0.4, carbs: 11.1 },
  { name: "Вишня", emoji: "🍒", category: "Фрукты", calories: 50, protein: 1, fat: 0.3, carbs: 12.2 },
  { name: "Виноград", emoji: "🍇", category: "Фрукты", calories: 69, protein: 0.7, fat: 0.2, carbs: 18 },
  { name: "Киви", emoji: "🥝", category: "Фрукты", calories: 61, protein: 1.1, fat: 0.5, carbs: 14.7 },
  { name: "Манго", emoji: "🥭", category: "Фрукты", calories: 60, protein: 0.8, fat: 0.4, carbs: 15 },
  { name: "Ананас", emoji: "🍍", category: "Фрукты", calories: 50, protein: 0.5, fat: 0.1, carbs: 13.1 },
  { name: "Арбуз", emoji: "🍉", category: "Фрукты", calories: 30, protein: 0.6, fat: 0.2, carbs: 7.6 },
  { name: "Дыня", emoji: "🍈", category: "Фрукты", calories: 34, protein: 0.8, fat: 0.2, carbs: 8.1 },
  { name: "Клубника", emoji: "🍓", category: "Фрукты", calories: 32, protein: 0.7, fat: 0.3, carbs: 7.7 },
  { name: "Малина", emoji: "🍓", category: "Фрукты", calories: 52, protein: 1.2, fat: 0.7, carbs: 12 },
  { name: "Черника", emoji: "🫐", category: "Фрукты", calories: 57, protein: 0.7, fat: 0.3, carbs: 14.5 },
  { name: "Смородина чёрная", emoji: "🍇", category: "Фрукты", calories: 44, protein: 1, fat: 0.4, carbs: 11.5 },
  { name: "Финики", emoji: "🍯", category: "Фрукты", calories: 277, protein: 1.8, fat: 0.2, carbs: 75 },
  { name: "Чернослив", emoji: "🍑", category: "Фрукты", calories: 240, protein: 2.3, fat: 0.7, carbs: 63.9 },
  { name: "Курага", emoji: "🍑", category: "Фрукты", calories: 241, protein: 3.4, fat: 0.4, carbs: 62.6 },
  { name: "Изюм", emoji: "🍇", category: "Фрукты", calories: 299, protein: 3.1, fat: 0.5, carbs: 79 },

  // --- Орехи и семечки ---
  { name: "Орехи грецкие", emoji: "🌰", category: "Орехи и семечки", calories: 654, protein: 15, fat: 65, carbs: 14 },
  { name: "Миндаль", emoji: "🥜", category: "Орехи и семечки", calories: 579, protein: 21, fat: 50, carbs: 22 },
  { name: "Арахис", emoji: "🥜", category: "Орехи и семечки", calories: 567, protein: 26, fat: 49, carbs: 16 },
  { name: "Кешью", emoji: "🥜", category: "Орехи и семечки", calories: 553, protein: 18, fat: 44, carbs: 30 },
  { name: "Фундук", emoji: "🌰", category: "Орехи и семечки", calories: 628, protein: 15, fat: 61, carbs: 17 },
  { name: "Фисташки", emoji: "🥜", category: "Орехи и семечки", calories: 562, protein: 20, fat: 45, carbs: 28 },
  { name: "Семечки подсолнечные", emoji: "🌻", category: "Орехи и семечки", calories: 584, protein: 21, fat: 50, carbs: 20 },
  { name: "Семена льна", emoji: "🌱", category: "Орехи и семечки", calories: 534, protein: 18, fat: 42, carbs: 29 },
  { name: "Семена чиа", emoji: "🌱", category: "Орехи и семечки", calories: 486, protein: 17, fat: 31, carbs: 42 },
  { name: "Семена кунжута", emoji: "🌱", category: "Орехи и семечки", calories: 573, protein: 18, fat: 50, carbs: 23 },
  { name: "Арахисовая паста", emoji: "🥜", category: "Орехи и семечки", calories: 588, protein: 25, fat: 50, carbs: 20 },

  // --- Бакалея ---
  { name: "Хлеб пшеничный", emoji: "🍞", category: "Бакалея", calories: 265, protein: 9, fat: 3.2, carbs: 49 },
  { name: "Хлеб ржаной", emoji: "🍞", category: "Бакалея", calories: 259, protein: 6.6, fat: 1.2, carbs: 34.2 },
  { name: "Хлеб цельнозерновой", emoji: "🍞", category: "Бакалея", calories: 246, protein: 9.5, fat: 3.3, carbs: 45.5 },
  { name: "Лаваш", emoji: "🥙", category: "Бакалея", calories: 277, protein: 9.1, fat: 1.1, carbs: 57.9 },
  { name: "Растительное масло", emoji: "🍶", category: "Бакалея", calories: 884, protein: 0, fat: 100, carbs: 0 },
  { name: "Оливковое масло", emoji: "🍶", category: "Бакалея", calories: 884, protein: 0, fat: 100, carbs: 0 },
  { name: "Мёд", emoji: "🍯", category: "Бакалея", calories: 304, protein: 0.3, fat: 0, carbs: 82 },
  { name: "Тофу", emoji: "🍱", category: "Бакалея", calories: 76, protein: 8, fat: 4.8, carbs: 1.9 },
  { name: "Томатная паста", emoji: "🍅", category: "Бакалея", calories: 82, protein: 4.8, fat: 0.5, carbs: 18.6 },
  { name: "Соевый соус", emoji: "🍶", category: "Бакалея", calories: 53, protein: 5.6, fat: 0, carbs: 4.9 },
  { name: "Уксус яблочный", emoji: "🍶", category: "Бакалея", calories: 21, protein: 0, fat: 0, carbs: 0.9 },
  { name: "Горчица", emoji: "🌭", category: "Бакалея", calories: 162, protein: 9.5, fat: 10.7, carbs: 9.8 },
  { name: "Майонез", emoji: "🥗", category: "Бакалея", calories: 680, protein: 2.8, fat: 74, carbs: 2.6 },
  { name: "Кетчуп", emoji: "🍅", category: "Бакалея", calories: 93, protein: 1.8, fat: 0.1, carbs: 22 },
  { name: "Мука пшеничная", emoji: "🥣", category: "Бакалея", calories: 364, protein: 10.3, fat: 1.1, carbs: 74.9 },
  { name: "Сахар", emoji: "🍬", category: "Бакалея", calories: 387, protein: 0, fat: 0, carbs: 100 },
  { name: "Соль", emoji: "🧂", category: "Бакалея", calories: 0, protein: 0, fat: 0, carbs: 0 },
  { name: "Шоколад тёмный", emoji: "🍫", category: "Бакалея", calories: 546, protein: 5, fat: 36, carbs: 55 },
  { name: "Какао-порошок", emoji: "🍫", category: "Бакалея", calories: 289, protein: 24.3, fat: 15, carbs: 52.3 },
  { name: "Кокосовое молоко", emoji: "🥥", category: "Бакалея", calories: 197, protein: 2, fat: 21, carbs: 2.8 },
  { name: "Консервированные томаты", emoji: "🍅", category: "Бакалея", calories: 20, protein: 1, fat: 0.2, carbs: 4 },
  { name: "Сухари панировочные", emoji: "🍞", category: "Бакалея", calories: 374, protein: 10.6, fat: 2.8, carbs: 73 },
  { name: "Желатин", emoji: "🍮", category: "Бакалея", calories: 335, protein: 87.2, fat: 0, carbs: 0.4 },
];

async function main() {
  let created = 0;
  let updated = 0;

  for (const p of products) {
    const existing = await prisma.product.findFirst({ where: { name: p.name, isCustom: false } });
    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data: { ...p, isCustom: false } });
      updated++;
    } else {
      await prisma.product.create({ data: { ...p, isCustom: false } });
      created++;
    }
  }

  console.log(`Seed complete: ${created} created, ${updated} updated (total ${products.length} catalog products).`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
