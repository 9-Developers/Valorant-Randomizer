# AGENTS.md — limpdick.io / valorant-randomizer

## Stack

- **Next.js 16** App Router, Turbopack dev (`next dev --turbo`)
- **React 19**, **TypeScript 6** (strict, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** + `@catppuccin/tailwindcss` (Catppuccin Mocha theme)
- **Bun** 1.3 (package manager; `bun.lock` committed)
- **Vercel** (Analytics + Speed Insights)
- **No tests**, no test framework

## Commands

| Command | What it does |
|---------|-------------|
| `bun dev` | Dev server (Turbopack) |
| `bun build` | Production build |
| `bun preview` | Build + start |
| `bun check` | **CI gate** — `eslint && tsc --noEmit` (run before push) |
| `bun fix` | `eslint --fix` |

Run `bun check` before every commit. It's the only verification step.

## Env

- Schema in `src/env.js` using `@t3-oss/env-nextjs` + zod
- Set `SKIP_ENV_VALIDATION=1` to bypass env checks (e.g., Docker)
- `.env` is ignored; `.env*.local` is ignored
- Only required variable: `NODE_ENV`

## Architecture

- **Path alias:** `~/*` → `./src/*`
- **Routes:** `/agent` (agents page), `/weapon` (weapon/loadout page), `/about` (info page), `/` redirects to `/agent`
- **Data:** `src/data/` — static typed arrays (`agents.ts`, `primaries.ts`, `sidearms.ts`, `armors.ts`)
- **Lib:** `src/lib/` — `functions.ts` (random selection, filtering by credits), `initialize.ts` (default state with random picks)
- **Components:** `src/app/_components/` (`header.tsx`, `settings.tsx`, `spinner.tsx`, `theme-switcher.tsx`)
- **Provider:** `src/providers/theme-provider.tsx` (next-themes wrapper)
- **Assets:** Game images in `assets/` (agents, primaries, sidearms, armors, roles); public images in `public/images/`
- **Styling:** Tailwind utility classes + `@apply` in `src/styles/globals.css`; `prettier-plugin-tailwindcss` auto-sorts classes

## CI

- **GitLab CI** (`.gitlab-ci.yml`), **not** GitHub Actions
- Pipeline: `bun install` → `bun check`
- SAST + Secret Detection templates enabled

## Style conventions

- **Imports:** `import/order` enforced — builtin > external > internal (`~/`) > sibling/parent > index. `import type` with inline type imports preferred.
- **Formatting:** Prettier with `prettier-plugin-tailwindcss` (no custom config beyond plugin)
- **ESLint:** recommended + strict type-checked rules, react-hooks, Prettier integration
