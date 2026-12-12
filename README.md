# MorPlan

**Plan a timetable at any Thai university by drag and drop, see class and exam clashes instantly, ask your university's rules in Thai with page citations, and follow your curriculum term by term.**

**Live:** https://morplan.vercel.app · **[▶ Watch 16s Feature Showcase (1920×1080)](docs/demo/morplan-showcase.mp4)**

> ไม่ใช่ระบบทางการของมหาวิทยาลัยใดๆ — a student project, not affiliated with any university or registration office.

![Planner](docs/screenshots/planner.png)

| Dragging shows every section as a slot (clashes in red) | Plans side by side |
|---|---|
| ![Drag](docs/screenshots/drag.png) | ![Compare](docs/screenshots/compare.png) |

| Import for any university: pasted tables read in the browser | Phone view |
|---|---|
| ![Import](docs/screenshots/import.png) | <img src="docs/screenshots/mobile.png" alt="Phone view" width="300"> |

| Rule Q&A for your university, with page citations | A university without documents yet: add one |
|---|---|
| ![Ask](docs/screenshots/ask.png) | ![Add a regulation document](docs/screenshots/ask-other.png) |

### Curriculum advisor

Pick university, faculty and major from lists (every TCAS university), add the year you entered, and MorPlan finds your curriculum and study plan. Tick what you have passed; it shows this term's courses, overdue ones, the electives you can take and how far along you are.

| Choose from lists, then pick the matching curriculum | This term in the co-op plan |
|---|---|
| ![Curriculum setup](docs/screenshots/curriculum-setup.png) | ![Curriculum term view](docs/screenshots/curriculum.png) |

| Electives you can still take | Progress by category and term |
|---|---|
| ![Electives](docs/screenshots/curriculum-electives.png) | ![Progress](docs/screenshots/curriculum-progress.png) |

Screenshots are taken from the live site with the built-in demo data (made-up courses), Chiang Mai University's bundled regulations and its shared computer science curriculum: `npx tsx scripts/screenshots.mts`.

## Architecture

```mermaid
flowchart LR
  Client["Student Browser (Planner + localStorage)"] <-->|"HTTPS + Nonce CSP + Same-Origin JSON"| Next["Next.js 16 App Router + Proxy"]
  Next -->|"Fail-safe 3s/5s pool + RLS"| Supa["Supabase (Postgres + Auth)"]
  Next -->|"In-process lexical index"| Rag["BM25 RAG + Bundled Corpus (data/pages.json)"]
  Next -->|"Optional AI read / extract"| Gemini["Google Gemini API"]
  Cron["3-Layer Keep-Alive (Vercel Cron / GHA / 12h Monitor)"] -->|"GET /api/health (20s cache, CRON_SECRET bypass)"| Next
```

Guest planning, bundled Chiang Mai University regulations, and the TCAS university/faculty catalog (`data/programs-th.json`) stay online even if Supabase pauses or stalls.

## What it does

- **Planner.** Drag a course onto the week grid. While you drag, every section of that course appears as a slot, and slots that would clash are red. Drop on one to place it, or drag it back to the list to remove it. It also works from the keyboard: Space picks up, arrows jump between sections, Space drops, Esc cancels, and screen readers get Thai announcements. On a phone you tap to pick a section and browse one day at a time.
- **Clash checks.** Class meetings (lecture and lab are checked separately), midterms, finals, and the same course placed twice are all flagged. Exam slots come from the pasted page (checked against its text), from the student, or from a university's *public* exam timetable where one is bundled (Chiang Mai University for now).
- **Plans A–E.** Compare them side by side: credits, clashes, free days, earliest and latest class. Share a read-only link, or export `.ics` (you confirm the term's first and last day of classes; weekly series plus exam events) or a PNG. The term (1, 2 or 3/summer and the year) is editable.
- **Rule Q&A per university.** Answers only from the chosen university's documents, never another's. Chiang Mai University comes with its regulations, fees, academic calendar and guides; for any other university a student finds or pastes a link on the university's site (shared with classmates once they confirm what was read), or uploads a PDF / pastes text that stays with them only. Every answer shows the document title and page. If the answer isn't in the documents it says **"ไม่พบ"**, and every answer ends with "ตรวจสอบกับประกาศทางการอีกครั้ง".
- **Curriculum advisor.** `/curriculum` asks for university, faculty, major and entry year. Faculties and majors come as lists for every university on TCAS, with a "type it yourself" way out. MorPlan looks for a curriculum someone has already confirmed; if there is none, it finds the faculty's curriculum page or reads a link, PDF or pasted text with AI, shows what it read for you to check, and drops any course code that is not in the document. Then it shows this term's courses from your study plan (normal, co-op or fast track), courses left over from earlier terms, the electives you can still take, minors and your credits by category. Tick what you have passed; MorPlan never asks for registration passwords or grades.
- **Import for any university.** `/import` has one university picker and no "default" university. A table the browser can read (codes such as `204101` or `CS101`) is parsed locally; anything else is read by AI, and every course code, time and exam date is checked against the pasted text before it is kept. "+ เพิ่มวิชาเอง" adds a course by hand with day toggles, up to six meeting times and exam dates.
- **Account (optional).** Sign in with email or Google to open the same plans on every device. A signed-in workspace lives only in the database, so signing out or switching accounts never shows one account's plans to another; work done before signing in is offered to a new account, not copied silently. `/account` lets you set a display name, see your sign-in methods, change or set a password (the current one is asked first, and other devices are signed out), sign out everywhere, and delete the account with all saved plans. Every password field has a show/hide button.

## Where the data comes from (and what MorPlan refuses to do)

- Since PDPA, most universities' course search (section, time, room, instructor) needs a login. MorPlan never asks for registration or university credentials and does not scrape behind the login. The student opens their registration site in their own browser, copies (or saves) the results page and pastes it into `/import`. Parsing happens in the browser. A manual form covers anything the parser can't read.
- Imported sections stay in the student's browser (or their MorPlan account). They are never pooled into a shared catalogue, so MorPlan doesn't republish what registration sites stopped publishing.
- The only thing scraped is the public exam timetable (`timetable_exam.php`, allowed by robots.txt): two requests per term with a 2 s gap, cached in `data/exams/`.
- The curriculum setup form lists each university's faculties and majors from the public TCAS program list (course.mytcas.com, run by ทปอ.; its terms only forbid bots that abuse the service). `scripts/fetch-programs.mts` downloads it once and keeps university → faculty → majors in `data/programs-th.json`.
- The regulation PDFs are public (`www.reg.cmu.ac.th/webreg/reg-files/…`). `data/docs.json` lists them, the PDFs themselves aren't committed, and the OCR text is in `data/pages.json`.

## RAG evaluation

Ran on 170 Thai questions ([eval/questions.jsonl](eval/questions.jsonl)): 145 answerable, each with a gold document, page and verbatim supporting quote, plus 25 unanswerable (11 of them near-misses such as "graduation ceremony date" or "late-registration fine amount"). Full table: [eval/results/latest.md](eval/results/latest.md).

| chunking | retriever | R@1 | R@5 | R@10 | MRR |
|---|---|---|---|---|---|
| clause | BM25 | 64.8% | 90.3% | 97.9% | 0.755 |
| clause | dense (e5-small) | 53.1% | 82.1% | 91.0% | 0.644 |
| **clause** | **hybrid (RRF)** | 60.0% | **91.7%** | 96.6% | 0.722 |
| paragraph | BM25 | 68.3% | 89.7% | 95.9% | 0.782 |
| fixed 700/150 | hybrid | 61.4% | 87.6% | 96.6% | 0.726 |

Page-level recall; a hit counts only if a retrieved chunk is on a gold page.

- **Hybrid vs. embeddings only:** hybrid adds about 10 points of R@5 over dense alone (91.7% vs 82.1%). On this OCR'd Thai text BM25 is already strong, and with Thai segmentation from `Intl.Segmenter` it beats dense at R@1. Hybrid's gain over BM25 is at R@5.
- **Query rewriting** (everyday words to document vocabulary: เทอม→ภาคการศึกษา, เกรดเฉลี่ย→ค่าลำดับขั้นสะสมเฉลี่ย, รีไทร์→พ้นสภาพ, …): R@5 goes from 89.0% to 91.7%.
- **"ไม่พบ" (abstention):** the threshold is tuned on a dev split and scored on a held-out test split. Top cosine similarity barely separates answerable from unanswerable questions (balanced accuracy 58%). *Query-term coverage* does better: the share of the question's IDF weight found in a top chunk, × cosine. It reaches 77% balanced accuracy, with 75% correct refusals and 21% false refusals. The test split has only 12 unanswerable questions, so treat these numbers as rough.
- **End to end** (extractive mode, test split): 78.8% get the right answer-vs-"ไม่พบ" decision, and 71.2% cite a gold page. Latency is about 8 ms p50 and 10 ms p95 once the model is loaded. Cost is $0 (local embeddings).
- **Production runs the lexical setup** (clause chunks + BM25, coverage ≥ 0.535) because the embedding runtime is too big for a Vercel function. On the same test split it gets the same 78.8% answer-vs-"ไม่พบ" decisions, cites a gold page 69.9% of the time (vs 71.2% for hybrid), and takes ~1 ms per question. Set `RAG_RETRIEVER=bm25` to use it.
- **Answer models (local only):** each model writes the answer from the same retrieved passages, and a fixed judge (`claude-sonnet-4-5`, not one of the graded models) scores faithfulness (every claim is in the cited passages) and correctness (agrees with the gold answer). All calls go through a local FreeLLMAPI router (OpenAI-compatible, `127.0.0.1:31415`) on free tiers. Full table: [eval/results/llm-compare.md](eval/results/llm-compare.md).

  | model | answer vs "ไม่พบ" | cites gold page | faithfulness | correctness | p50 / p95 ms |
  |---|---|---|---|---|---|
  | Typhoon 2.5 30B-A3B | **80.0%** | 63.0% | 67.9% | 75.0% | **1163** / 3052 |
  | Claude Haiku 4.5 | 74.1% | 67.1% | **82.4%** | **88.2%** | 1326 / 18991 |
  | extractive (no LLM) | 78.8% | **71.2%** | — | — | 8 / 10 |

  Typhoon (Thai-tuned) is fast and refuses the least, but it adds claims the passages don't support more often than Haiku does. Neither beats the extractive answer at citing a gold page. gpt-oss-120b and Gemini 3 Flash hit the free-tier quota mid-run, so they are left out. **Production stays extractive** (BM25, no LLM); the LLM path only runs locally with `LLM_PROVIDER=freellmapi`.

Known limitation: the central regulations are scanned images, and Tesseract misreads Thai digits (๔↔๕, ๖/๘→๒). 13 answerable questions have a key number the OCR text gets wrong. They are tagged `ocrMismatch`, which is why every citation links to the original page. The questions were drafted with AI help from the documents. The numbers were checked against rendered page images, and a human should still spot-check them.

## Reliability, security and privacy

- **24/7 uptime and graceful fallback:** 3-layer keep-alive (`vercel.json` daily cron, `.github/workflows/keepalive.yml`, plus a 12-hour external monitor) hits `/api/health`, which runs a real table query (`curricula`) and Auth health check behind a 20-second cache (`CRON_SECRET` bypasses cache). Bounded DB pool timeouts (`src/db/index.ts`), 3-second auth timeouts (`src/proxy.ts`, `src/lib/auth.ts`), and static fallbacks keep guest planning, TCAS options, and bundled CMU regulations running if Supabase stalls.
- **No registration or university credentials, ever.** Section data is pasted by the student and parsed in the browser.
- **Google sign-in** uses Supabase OAuth with PKCE; `/auth/callback` only redirects to same-site paths, and OAuth `redirectTo` prefers canonical `NEXT_PUBLIC_APP_URL`. The button appears when `AUTH_GOOGLE_ENABLED=true`, after the Google provider is set up in Supabase (Google Cloud OAuth client, redirect URI `https://<project>.supabase.co/auth/v1/callback`).
- **CSP with per-request nonces** (`script-src 'nonce-…' 'strict-dynamic'`, `frame-ancestors 'none'`, `object-src 'none'`), plus nosniff, `X-Frame-Options: DENY`, strict referrer and permissions policies, HSTS, no `X-Powered-By`, `productionBrowserSourceMaps: false`, and `no-store` on API responses. See `src/proxy.ts` and `next.config.ts`.
- **SSRF DNS/IP guard:** `fetchAcademic()` allows `.ac.th` / `.edu` hosts only, resolves DNS before each hop to block private, loopback, link-local, and multicast IPs (`src/lib/security/net.ts`), and rejects `https:` to `http:` redirect downgrades.
- **RAG prompt isolation & crisis guardrail:** retrieved passages and queries are wrapped in escaped `<documents>` and `<question>` tags (`src/lib/rag/answer.ts`). Self-harm queries match a deterministic pre-check (`src/lib/rag/crisis.ts`) and immediately return Thai helpline numbers (`1323`, `02-113-6789`) without calling DB or LLM.
- **CSRF & payload bounds:** every state-changing API requires same-origin JSON (which forces a CORS preflight that is never granted), bounded JSON body sizes, and length-capped zod schemas. Sign-out checks Origin, and server actions are origin-checked by Next.js.
- **Shared-table limits & deduplication:** confirmed links in `curricula` and `regulations` deduplicate by normalized `sourceUrl` and cap shared rows per university (30 curricula, 25 regulations).
- **Rate limits in Postgres** for ask, share, events, workspace sync, and sign-in/sign-up. Keys use salted SHA-256 (`RATE_LIMIT_SALT`), so no raw IP address is stored.
- **Database:** RLS is on, and the Supabase `anon`/`authenticated` roles have no table privileges (`REVOKE ALL`). Only the server's own connection reads or writes. The session cookie (`sb-morplan-auth`) is `httpOnly` + `SameSite=Lax`.
- **Checks:** `src/lib/security/guard.test.ts` and `src/lib/security/shared-cap.test.ts` cover the guards, `e2e/security.spec.ts` covers headers, forged requests and CSP violations, and Dependabot watches dependencies.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind 4 · @dnd-kit · Supabase (Auth + Postgres + pgvector) · Drizzle · zod · `@huggingface/transformers` (multilingual-e5-small, in process) · Gemini REST (optional) · Tesseract `tha` in Docker for OCR · Vitest + fast-check · Playwright · GitHub Actions.

```
src/lib/core      timetable domain: day patterns, clash detection, reg import parser, exam timetable, .ics
src/lib/workspace plans reducer + browser storage (validated with zod, never throws)
src/lib/rag       Thai tokenizer, chunkers, BM25, embeddings, RRF, coverage signal, answer
src/components    planner UI (calendar, drag & drop, section picker, panels)
ingest/           Dockerised OCR (PyMuPDF + Tesseract) → data/pages.json
eval/             questions, metrics (unit-tested), runner, results
```

## Run it locally

Needs Node 24+ and Docker.

```bash
npm install
npx supabase start -x studio,storage-api,imgproxy,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta
cp .env.example .env.local   # fill keys from `npx supabase status`
npm run db:migrate
npm run index                # chunk + embed the corpus into pgvector (~2 min)
npm run dev -- -p 3100
```

| command | what |
|---|---|
| `npm test` | 300 unit tests (clash detection incl. property tests, parsers, ics, RAG, SSRF/health/security, eval metrics) |
| `npm run test:e2e` | Playwright: mouse drag, keyboard placement + clash, picker, share link, ask, phone view |
| `npm run eval` | RAG evaluation → `eval/results/latest.{json,md}` |
| `EVAL_LLM_MODELS=typhoon-2.5-30b-a3b-instruct,claude-haiku-4-5 npm run eval` | compare answer models through a local FreeLLMAPI router (`FREELLMAPI_KEY` in `.env.local`; optional `EVAL_JUDGE_MODEL`, `EVAL_LLM_DELAY_MS`) → `eval/results/llm-compare.{json,md}` |
| `npx tsx --conditions=react-server scripts/seed-curriculum.mts --kind curriculum|electives|minors --university U (--url URL | --file PATH --title T) [--yes]` | owner-only: read a trusted curriculum document into the shared table (preview without `--yes`; refuses a non-local `DATABASE_URL` without `--allow-remote`; skips an existing row unless `--replace`) |
| `npm run fetch:exams 2/2569` | refresh the public exam timetable |
| `npx tsx scripts/fetch-programs.mts` | refresh faculties and majors from TCAS (about once a year) → `data/programs-th.json`, and add new names to `data/universities-th.json` |
| `docker build -t morplan-ingest ingest && docker run --rm -v "$PWD/data:/data" morplan-ingest` | re-OCR the corpus |

## Status

- Deployed 2026-11-04 to Vercel (`morplan.vercel.app`) with a hosted Supabase project (Auth + Postgres) in ap-southeast-1. The Playwright suite runs against it with `E2E_BASE_URL=https://morplan.vercel.app npm run test:e2e`.
- No real users or usage numbers yet; anonymous counters (imports, shares, questions) are in place.
- The reg import parser was written without a real logged-in results page, because that page isn't public. A saved sample in `samples/` will become a test fixture.
- Curriculum advisor (`/curriculum`) deployed 2026-11-15 with the CMU computer science curriculum (64+), its major electives and the CMU minors list seeded on production; faculty and major lists from TCAS. Other curricula are read on demand. See `HANDOFF.md`.
- Any Thai university, account isolation and per-university regulations (`regulations` table, migration 0004) deployed 2026-11-21. Only Chiang Mai University has bundled regulations and an exam table so far; other universities start empty until a student adds a document.

### Production env & 2-minute External Monitor setup

Set these production environment variables in Vercel (in addition to Supabase and Gemini keys):

- `NEXT_PUBLIC_APP_URL=https://morplan.vercel.app` (canonical OAuth redirect origin)
- `RATE_LIMIT_SALT` (random 32+ character string for hashed rate-limit keys)
- `CRON_SECRET` (also added as a GitHub repository secret so `keepalive.yml` and Vercel Cron bypass the 20s `/api/health` cache)

External monitor (2 minutes on UptimeRobot or Cron-job.org): create an HTTP `GET` monitor targeting `https://morplan.vercel.app/api/health` every 12 hours (expects HTTP `200`). Together with `vercel.json` (`17 4 * * *`) and `.github/workflows/keepalive.yml`, Supabase stays active without manual pings.
