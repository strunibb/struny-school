const telegram = "https://t.me/nikguitar";
// Temporary direct intake while the consultation bots are not used on the site.
export const maxChat = "https://max.ru/u/f9LHodD0cOLXt7FiBI3gIrHIDsq4WtwOmbdOVitBuT90U9nfwLZYmEKrSRA";
export const telegramDraft = (message) => telegram + "?text=" + encodeURIComponent(message);

export const coursePlans = [
  {
    key: "basic",
    title: "Самостоятельно",
    price: "5 990",
    goal: "course_tg_open",
    selection: "Курс «Базовый минимум» самостоятельно — 5 990 ₽",
    points: [
      "Полная программа курса",
      "Доступ ко всем материалам на год",
      "Видео, упражнения и PDF",
      "Тренажёры для самостоятельной практики",
    ],
    note: "Проходите уроки в удобном темпе.",
  },
  {
    key: "review",
    title: "С проверкой",
    price: "9 990",
    goal: "course_plus_tg_open",
    selection: "Курс «Базовый минимум» с проверкой — 9 990 ₽",
    points: [
      "Та же полная программа курса",
      "Доступ ко всем материалам на год",
      "Проверка домашних заданий — 3 месяца",
      "Исправления и рекомендации Никиты",
    ],
    note: "Итоговое задание по разделу и одна повторная проверка после исправлений.",
  },
];

export function courseMessage(plan, campaignLine) {
  return [
    "Здравствуйте! Хочу купить курс «Базовый минимум».",
    "Тариф: «" + plan.title + "», " + plan.price + " ₽.",
    campaignLine,
  ].filter(Boolean).join("\n");
}
