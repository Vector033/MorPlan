# MorPlan

**Drag-and-drop timetable planner, curriculum advisor, and cited Thai regulation Q&A for any university in Thailand.**

**Live:** https://morplan.vercel.app · **[▶ Watch 16s Feature Showcase (1920×1080)](docs/demo/morplan-showcase.mp4)**

> ไม่ใช่ระบบทางการของมหาวิทยาลัยใดๆ — a student project, not affiliated with any university or registration office.

![Planner](docs/screenshots/planner.png)

| Dragging previews every section (clashes in red) | Plans A–E side by side |
|---|---|
| ![Drag](docs/screenshots/drag.png) | ![Compare](docs/screenshots/compare.png) |

| Browser-parsed import for any university | Phone view (Pixel 7) |
|---|---|
| ![Import](docs/screenshots/import.png) | <img src="docs/screenshots/mobile.png" alt="Phone view" width="300"> |

| University-scoped rule Q&A with page citations | Empty university state: add a `.ac.th` doc or PDF |
|---|---|
| ![Ask](docs/screenshots/ask.png) | ![Add a regulation document](docs/screenshots/ask-other.png) |

### Curriculum advisor (77 TCAS universities / 859 faculties)

Pick university, faculty, major, and entry year from `data/programs-th.json`, then tick passed courses to track term plans, overdue courses, remaining electives, and category progress.

| Setup from TCAS lists & shared curriculum match | Co-op term view |
|---|---|
| ![Curriculum setup](docs/screenshots/curriculum-setup.png) | ![Curriculum term view](docs/screenshots/curriculum.png) |

| Remaining electives | Progress by category & term |
|---|---|
| ![Electives](docs/screenshots/curriculum-electives.png) | ![Progress](docs/screenshots/curriculum-progress.png) |

## What it does

- **Planner & clash detection:** Drag courses onto the weekly grid or place via keyboard (`Space`, arrow keys, `Esc`, with Thai screen-reader announcements). Flags lecture/lab overlaps, midterms, finals, and duplicate courses immediately.
- **Plans A–E & export:** Compare credits, clashes, free days, and earliest/latest class times side by side. Share immutable read-only snapshots (`/s/[id]`), or export `.ics` calendars and PNGs.
- **Curriculum advisor (`/curriculum`):** Covers 77 Thai universities and 859 faculties from TCAS (`data/programs-th.json`), with CMU CS + 52 electives + 91 minors pre-seeded. Reads other `.ac.th`/`.edu` curricula or uploads via AI and strips hallucinated course codes not found in the source text.
- **Per-university rule Q&A (`/ask` & global drawer):** Answers strictly from the selected university's corpus (bundled CMU regulations in `data/pages.json`, shared `.ac.th`/`.edu` links, or private uploads/pastes). Abstains with `"ไม่พบ"` when unsupported and cites document title + source page.
- **Browser-first import (`/import`) & zero credentials:** Never asks for university passwords or scrapes behind logins. Students paste their own registration search results (parsed locally in-browser, with AI fallback for unstructured text) or enter sections manually.

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Planner + localStorage)"] -->|"Static CDN HIT (/, /about, sin1)"| Edge["Vercel Edge + Firewall"]
  Browser -->|"Dynamic routes + Nonce CSP + /api/session"| Next["Next.js 16 (App Router + src/proxy.ts)"]
  Next -->|"Pool (max 3, 5s timeout) + RLS (morplan.*)"| Supa["Shared Supabase (Postgres + Auth)"]
  Next -->|"In-process lexical index (~1 ms)"| Rag["BM25 RAG + data/pages.json"]
  Next -->|"Optional AI extract / SSRF-guarded fetch"| Gemini["Google Gemini API / .ac.th"]
  GHA["GitHub Actions (3-day backup)"] -->|"GET /api/health (Edge s-maxage=60)"| Edge
```

- **Static Edge + fast client session:** `/` and `/about` serve from Vercel Edge (`X-Vercel-Cache: HIT`, `sin1`) with zero serverless compute on cold visits. `AuthSessionProvider` syncs via `GET /api/session`, which short-circuits immediately without hitting Supabase when `sb-morplan-auth` is absent.
- **Shared Supabase (`morplan.*`) & graceful fallback:** All 7 tables live in `morplan.*` with RLS enabled and `REVOKE ALL` from `anon`/`authenticated`. `SHARED_AUTH_PROJECT=true` scrubs only `morplan.workspaces` on account erasure and never touches shared `auth.users`. `/api/health` checks `morplan.curricula` + Auth behind Edge caching (`s-maxage=60, stale-while-revalidate=300`) and a 20s in-process cache (`CRON_SECRET` bypass), backed by a lightweight 3-day GitHub Actions ping (`.github/workflows/keepalive.yml`). Guest planning, TCAS lists, and CMU Q&A work offline from static data (`data/pages.json`, `data/programs-th.json`) if the DB stalls.
- **Security & bot defense:** Per-request nonce CSP on dynamic/auth routes (`src/proxy.ts`), static CSP + security headers (`X-Frame-Options: DENY`, `nosniff`, HSTS preload, `COOP`, `productionBrowserSourceMaps: false`) in `next.config.ts`, AI crawler disallows (`src/app/robots.ts`) + Vercel Edge Firewall bot protection, SSRF DNS/IP guard (`src/lib/security/net.ts`: `.ac.th`/`.edu` allowlist, blocks private/loopback/link-local/multicast IPs and `https:` → `http:` downgrades), salted Postgres rate limits, RAG `<documents>`/`<question>` prompt isolation (`src/lib/rag/answer.ts`), deterministic crisis helpline response (`1323`, `02-113-6789` in `src/lib/rag/crisis.ts`), and PDPA/subprocessor disclosures on `/about`.

## RAG evaluation

Evaluated on 170 Thai questions ([eval/questions.jsonl](eval/questions.jsonl)): 145 answerable (gold doc, page, verbatim quote) + 25 unanswerable. Full logs: [eval/results/latest.md](eval/results/latest.md), [eval/results/llm-compare.md](eval/results/llm-compare.md).

| chunking | retriever | R@1 | R@5 | R@10 | MRR |
|---|---|---|---|---|---|
| clause | BM25 | 64.8% | 90.3% | 97.9% | 0.755 |
| clause | dense (`e5-small`) | 53.1% | 82.1% | 91.0% | 0.644 |
| **clause** | **hybrid (RRF)** | 60.0% | **91.7%** | 96.6% | 0.722 |
| paragraph | BM25 | **68.3%** | 89.7% | 95.9% | **0.782** |
| fixed 700/150 | hybrid | 61.4% | 87.6% | 96.6% | 0.726 |

- **Production runs `RAG_RETRIEVER=bm25`** (clause chunks, coverage ≥ 0.535): 78.8% answer-vs-`"ไม่พบ"` accuracy, **69.9% gold page citation** (vs 71.2% hybrid), **~1 ms** per question, $0 cost, and keeps the ~400 MB embedding runtime out of Vercel functions.
- **Query rewriting** (colloquial Thai → regulation terms, e.g. เทอม → ภาคการศึกษา) lifts hybrid R@5 from 89.0% to 91.7%.

| answer model (local eval) | answer vs `"ไม่พบ"` | cites gold page | faithfulness | correctness | p50 / p95 ms |
|---|---|---|---|---|---|
| Typhoon 2.5 30B-A3B | **80.0%** | 63.0% | 67.9% | 75.0% | **1163** / 3052 |
| Claude Haiku 4.5 | 74.1% | 67.1% | **82.4%** | **88.2%** | 1326 / 18991 |
| extractive (prod, no LLM) | 78.8% | **71.2%** | — | — | 8 / 10 |

Known limit: scanned regulation PDFs OCR'd with Tesseract occasionally misread Thai digits (๔↔๕, ๖/๘→๒; 13 `ocrMismatch` questions), so every citation links straight to the original PDF page.

## Stack & local setup

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 · `@dnd-kit/core` · Supabase (`morplan.*` Postgres + Auth + pgvector) · Drizzle ORM · zod · Vitest + fast-check · Playwright.

Needs Node 24+ and Docker:

```bash
npm install
npx supabase start -x studio,storage-api,imgproxy,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta
cp .env.example .env.local   # fill keys from `npx supabase status`
npm run db:migrate
npm run index                # chunk + embed corpus into pgvector (~2 min)
npm run dev -- -p 3100
```

| command | purpose |
|---|---|
| `npm test` | **302 unit tests** across 28 files (clashes, parsers, `.ics`, RAG, SSRF/health/session/security) |
| `npm run test:e2e` | **36 Playwright E2E tests** across 7 files (desktop + Pixel 7 mobile) |
| `npm run eval` | Run 170-question RAG benchmark → `eval/results/latest.md` |
| `npx tsx scripts/screenshots.mts` | Refresh `docs/screenshots/*.png` from live deployment |
