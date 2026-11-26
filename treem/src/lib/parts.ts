import T_B2C from "../data/t_b2c.js";
import T_B2B from "../data/t_b2b.js";
import T_QA from "../data/t_qa.js";
import T_SUPPORT from "../data/t_support.js";
import T_A11Y from "../data/t_a11y.js";
import T_AI from "../data/t_ai.js";
import T_PERF from "../data/t_perf.js";
import T_PRIV from "../data/t_priv.js";
import T_GAMES from "../data/t_games.js";

export type MetricNode = {
  id: string;
  code?: string;
  name: string;
  short?: string;
  why?: string;
  formula?: string;
  tags?: string[];
  howImprove?: string[];
  pitfalls?: string[];
  related?: string[];
  children?: MetricNode[];
};

export type PartKey =
  | "b2c"
  | "b2b"
  | "qa"
  | "support"
  | "a11y"
  | "ai"
  | "perf"
  | "priv"
  | "games";

export type PartMeta = {
  key: PartKey;
  name: string;
  title: string;
  description: string;
  homeImg: string;
  homeDesc: string;
  tree: MetricNode;
};

export const PARTS: PartMeta[] = [
  {
    key: "b2c",
    name: "B2C",
    title: "B2C метрики — дерево роста и удержания",
    description:
      "Метрики роста и удержания в массовых продуктах: активация, D-ретеншен, LTV/CAC и монетизация.",
    homeImg: "main/main_1.png",
    homeDesc:
      "Метрики роста и удержания в массовых продуктах: от активации и D-ретеншена до LTV/CAC и монетизации.",
    tree: T_B2C as MetricNode,
  },
  {
    key: "b2b",
    name: "B2B",
    title: "B2B метрики — аккаунты, продажи и NRR",
    description:
      "B2B-метрики: продажи, внедрение, adoption по ролям, GRR/NRR, seats и ACV.",
    homeImg: "main/main_2.png",
    homeDesc:
      "Метрики, где важны аккаунты и выручка: продажи, внедрение, adoption по ролям и расширение (GRR/NRR, seats, ACV).",
    tree: T_B2B as MetricNode,
  },
  {
    key: "qa",
    name: "QA",
    title: "QA метрики — качество и стабильность",
    description:
      "Метрики качества: баги, регрессии, покрытие, дефекты в проде и скорость исправлений.",
    homeImg: "main/main_3.png",
    homeDesc:
      "Метрики качества и стабильности: баги, регрессии, тестовое покрытие, дефекты в проде и скорость исправлений.",
    tree: T_QA as MetricNode,
  },
  {
    key: "support",
    name: "Support",
    title: "Support метрики — SLA, CSAT и опыт поддержки",
    description:
      "Метрики поддержки: SLA, время ответа, FCR, CSAT/CES и причины тикетов.",
    homeImg: "main/main_4.png",
    homeDesc:
      "Метрики поддержки и клиентского опыта: SLA, время ответа, решаемость с первого обращения, CSAT/CES и причины тикетов.",
    tree: T_SUPPORT as MetricNode,
  },
  {
    key: "a11y",
    name: "Accessibility",
    title: "Accessibility метрики — WCAG и инклюзивность",
    description:
      "Метрики доступности: WCAG, assistive tech, аудиты, инклюзивный UX и скорость исправления барьеров.",
    homeImg: "main/main_6.png",
    homeDesc:
      "Метрики доступности и инклюзивности: WCAG, assistive tech, автоматический и ручной аудит, инклюзивный UX и скорость исправления барьеров.",
    tree: T_A11Y as MetricNode,
  },
  {
    key: "ai",
    name: "AI",
    title: "AI метрики — качество LLM и стоимость",
    description:
      "Метрики AI/LLM: галлюцинации, успешность задач, latency, token cost, safety и eval-регрессии.",
    homeImg: "main/main_7.png",
    homeDesc:
      "Метрики для AI/LLM в продукте: галлюцинации, успешность задач, задержки, token cost, безопасность и качество eval-регрессий.",
    tree: T_AI as MetricNode,
  },
  {
    key: "perf",
    name: "Performance",
    title: "Performance метрики — скорость и стабильность",
    description:
      "Скорость и отзывчивость: Core Web Vitals, загрузка, API, runtime, uptime и доставка ресурсов.",
    homeImg: "main/main_8.png",
    homeDesc:
      "Скорость, стабильность и отзывчивость продукта: Core Web Vitals, загрузка, API, runtime, uptime и доставка ресурсов.",
    tree: T_PERF as MetricNode,
  },
  {
    key: "priv",
    name: "Privacy",
    title: "Privacy метрики — безопасность и приватность",
    description:
      "Приватность и безопасность: аутентификация, защита данных, согласия, угрозы и инциденты.",
    homeImg: "main/main_9.png",
    homeDesc:
      "Безопасность пользователя и приватность: аутентификация, защита данных, согласия, угрозы, инциденты и прозрачность.",
    tree: T_PRIV as MetricNode,
  },
  {
    key: "games",
    name: "Games",
    title: "Games метрики — игровые продуктовые показатели",
    description: "Метрики для игровых продуктов и игровых механик.",
    homeImg: "main/main_1.png",
    homeDesc: "Метрики для игровых продуктов и игровых механик.",
    tree: T_GAMES as MetricNode,
  },
];

export const PART_BY_KEY = Object.fromEntries(PARTS.map((p) => [p.key, p])) as Record<
  PartKey,
  PartMeta
>;

export const SITE = {
  name: "Дерево метрик",
  url: "https://sidorkin.dev/treem/",
  cover: "https://sidorkin.dev/treem/cover.jpg",
  defaultTitle: "Продуктовые метрики: связи, иерархия, ловушки и советы",
  defaultDescription: "Понятный гайд по иерархии метрик. Разбираем зависимости.",
};

export const SANDBOX_PAGES = [
  {
    slug: "formulas",
    hash: "sandbox_t",
    mode: 0,
    title: "Конструктор формул — песочница метрик",
    description:
      "Выберите метрику и введите значения, чтобы рассчитать результат по формуле.",
    name: "Конструктор формул",
  },
  {
    slug: "funnel",
    hash: "sandbox_t",
    mode: 1,
    title: "Конструктор воронки — песочница метрик",
    description:
      "Настройте этапы воронки и посмотрите, сколько пользователей дойдёт до цели.",
    name: "Создать воронку",
  },
  {
    slug: "quiz",
    hash: "sandbox_t",
    mode: 2,
    title: "Угадай метрику — квиз из 40 вопросов",
    description:
      "Прочитайте описание и выберите метрику. Проверьте себя в квизе из 40 вопросов.",
    name: "Угадай метрику",
  },
] as const;
