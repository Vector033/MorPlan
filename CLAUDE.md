# MorPlan — Engineering & Agent Context

Live: https://morplan.vercel.app · Portfolio: https://vector033.github.io · GitHub: Vector033

## What MorPlan Does
Universal Thai university timetable planner, curriculum advisor, and per-university Thai regulation Q&A (BM25/hybrid RAG with page citations).
- **Planner:** Drag-and-drop weekly grid (`@dnd-kit/core`) + keyboard navigation + instant class/midterm/final clash detection.
- **Multi-plan & Export:** Plans A–E side-by-side comparison, immutable read-only share links (`/s/[id]`), `.ics` calendar export, PNG export.
- **Curriculum Advisor:** 77 TCAS universities / 859 faculties (`data/programs-th.json`), shared verified curricula from `.ac.th`/`.edu` sources, elective & minor tracking.
- **Regulation Q&A:** University-scoped BM25 RAG (bundled CMU corpus + shared/private docs), abstains with `"ไม่พบ"` when unsupported, cites source page links.

## Hard Rules & Guardrails
- **Never request university/registration passwords or scrape behind logins.** Students paste/import their own search results or enter courses manually.
- **Unofficial notice:** Keep `"ไม่ใช่ระบบทางการของมหาวิทยาลัยใดๆ"` and `"ตรวจสอบกับประกาศทางการอีกครั้ง"` visible.
- **Shared Supabase (`morplan` schema):** All tables live in the `morplan` Postgres schema with RLS enabled and `REVOKE ALL` from `anon, authenticated`. When `SHARED_AUTH_PROJECT=true`, account deletion scrubs only `morplan.workspaces` and signs out (never deletes shared `auth.users`).
- **Always-On & Static Edge:** `/` and `/about` serve statically from Vercel Edge (`sin1`) with client sync via `GET /api/session`; `/api/health` uses Edge caching (`s-maxage=60, stale-while-revalidate=300`) + 20s in-process cache (`CRON_SECRET` bypass) with a 3-day `.github/workflows/keepalive.yml` backup, bounded DB/Auth timeouts, and static fallbacks (`data/pages.json`, `data/programs-th.json`).
- **Security & Compliance:** Per-request nonce CSP (`src/proxy.ts`, cookie-gated session refresh) on dynamic/auth routes, static CSP + security headers (`next.config.ts`), `/robots.txt` (`src/app/robots.ts`) + Vercel Edge Firewall, SSRF DNS/IP blocking (`src/lib/security/net.ts`), canonical `NEXT_PUBLIC_APP_URL`, RAG `<documents>`/`<question>` prompt isolation, deterministic crisis guardrail (`1323`), Postgres salted rate limits, `productionBrowserSourceMaps: false`, and PDPA/Subprocessor disclosures on `/about`.
- **UI/UX & Copy:** Soft-campus design tokens (`src/app/globals.css`), 10 Mobile Web UX rules (`>=16px` inputs, `overscroll-contain`, `touch-action: manipulation`, `inputMode`, `enterKeyHint`), React 19 forms via `submitKeepingValues`, natural Thai/English copy (`humanizer`).

## Stack & Commands
- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Drizzle ORM, Supabase (Postgres + Auth + pgvector), Vitest + fast-check, Playwright.
- Dev server port: `3100` · Local Supabase ports: `553xx`.
- Verification gates before commit:
  - `npm run lint`
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm run test:e2e` (with local Supabase started via `npx supabase start -x studio,storage-api,imgproxy,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta`)

## Working Preferences
- Reply in concise natural Thai (`caveman` discipline: answer first, zero filler, all facts intact).
- Minimal surgical diffs (`ponytail`), zero unnecessary boilerplate.
- Keep public repo clean (`README.md`, `CLAUDE.md`, `LICENSE`, source/tests/infra only — gitignore local handoff/design scratch files).
- **Always ask before `git push`, remote DB migrations, or production deploy.**
