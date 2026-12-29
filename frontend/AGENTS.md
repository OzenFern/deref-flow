# Frontend — DerefFlow

React 19 + TypeScript SPA for the DerefFlow URL shortener. See `../backend/AGENTS.md` for the API and `../ROADMAP.md` for milestones.

Toolchain is **Vite+** (`vp` CLI wraps Vite/Rolldown/Vitest/Oxlint/Oxfmt). Docs: `node_modules/vite-plus/docs` or https://viteplus.dev/guide/.

## Layout

- `src/routes/` — file-based TanStack Router routes. `routeTree.gen.ts` is generated; never edit it (fmt/lint already ignore it).
- `src/components/ui/` — shadcn-style primitives on **Base UI** (`@base-ui/react`), not Radix. Regenerate via `pnpm exec shadcn add`.
- `src/components/{forms,layout,dialogs}/` — feature components.
- `src/lib/` — `api.ts` (fetch wrapper + `ApiError`), `auth.ts`/`session.ts` (auth store + `sessionQuery` + `useAuth()`), `links.ts` (link queries/mutations), `theme.ts`, `utils.ts` (`cn`).
- `src/schemas/` — zod schemas shared by forms.
- `src/styles/` — `tokens.css` (design tokens), `styles.css` (components/utilities), `base.css` (element defaults). Imported once in `__root.tsx`.
- `e2e/` — Playwright specs (excluded from Vitest). `src/lib/session.test.ts` is the only unit test.

## Conventions

- Imports use `#/` or `@/` aliases (both map to `src/`); `#/` is preferred and keeps the `.ts` extension (`"#/lib/links.ts"`).
- Server state lives in TanStack Query only — `src/lib/*.ts` colocates `queryOptions`/`useMutation`. Auth session state is mirrored into a `useSyncExternalStore` store in `session.ts`; components read `useAuth()`, never re-query `/auth/me`.
- `is_active` on links is tri-state-ish in forms: the "Link is active" checkbox only renders in edit mode.
- CSS tokens: design tokens were renamed to avoid colliding with shadcn's `@theme inline` names — use `--color-brand`/`--color-ink-3`, never reintroduce `--color-accent`/`--color-muted` (they resolve to surfaces, not text). Dark mode swaps happen in `.dark` blocks; keep `color-scheme` in sync.
- The Hallmark photo-slot styles in `base.css` target `[data-photo]` — do NOT change them back to bare `[data-slot]`; every shadcn component uses `data-slot` and the gradient/overflow rules will break all of them.
- Tailwind v4 syntax: important modifier is a suffix (`px-4!`), not prefix.
- Forms use `react-hook-form` + `@hookform/resolvers` + zod schemas from `src/schemas/`.

## Commands

- `vp install` — install deps (pnpm; npm fails on `devEngines`).
- `vp dev` — dev server on :5173; proxies `/api/`, `/auth/login|register|logout|me` to `API_TARGET` from `.env` (gitignored; copy `.env.example`). Navigations (`Accept: text/html`) bypass the proxy and get the SPA — don't remove the `bypass` in `vite.config.ts`.
- `vp check` — format + lint + typecheck (run `vp check --fix` to autofix).
- `vp test` — Vitest unit tests.
- `vp run test:e2e` — Playwright; auto-starts the dev server (`webServer` in `playwright.config.ts`). Link specs mock the API; no backend needed.
- `vp run generate-routes` — regenerate `routeTree.gen.ts` after adding/removing route files.
- `vp build` — production build.

## CI

`.github/workflows/frontend-ci.yml` runs `vp check`, `vp run test`, `vp run test:e2e` on changes under `frontend/**`.
