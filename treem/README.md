# Дерево метрик (treem)

SEO-friendly мультистраничный сайт на **Astro** (static site generation).

## Почему Astro (а не «Astro Blog»)

- Нужны сотни индексируемых HTML-страниц с уникальными `title` / `description` — это сильная сторона Astro SSG.
- Общие layout / UI-kit / клиентское поведение дерева сохраняются.
- Шаблон **Astro Blog** не подходит: это не блог, а справочник метрик + интерактивы. Используется Astro как генератор страниц, без blog-коллекций.

## URL-схема

| Было (hash) | Стало |
|---|---|
| `#home` | `/treem/` |
| `#b2c` | `/treem/b2c/` |
| `#b2c_nsm` | `/treem/b2c/nsm/` |
| `#sandbox` | `/treem/sandbox/` |
| `#sandbox_t` | `/treem/sandbox/formulas/` (+ funnel, quiz) |

Старые закладки с `#…` автоматически редиректятся скриптом `scripts/legacy-hash-redirect.js`.

## Команды

```bash
npm install
npm run dev      # http://localhost:4321/treem/
npm run build    # → dist/
npm run preview
```

## Деплой

Содержимое `dist/` публикуется в `https://sidorkin.dev/treem/` (base path уже `/treem`).

OG-картинка для всех страниц: `cover.jpg`.
