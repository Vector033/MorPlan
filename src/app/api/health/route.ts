import { NextResponse } from "next/server";
import { db } from "@/db";
import { curricula } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROBE_TIMEOUT_MS = 4_000;
const CACHE_TTL_MS = 20_000;

type HealthBody = { ok: boolean; db: boolean; auth: boolean; ts: string };
let cached: { body: HealthBody; status: number; until: number } | null = null;

async function probeDb(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const query = Promise.resolve(db.select({ id: curricula.id }).from(curricula).limit(1));
    void query.catch(() => {});
    await Promise.race([
      query,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("db timeout")), PROBE_TIMEOUT_MS);
      }),
    ]);
    return true;
  } catch (e) {
    console.error("health db probe failed:", e instanceof Error ? e.message : "unknown");
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function probeAuth(): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return true;
  try {
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const res = await fetch(`${base.replace(/\/$/, "")}/auth/v1/health`, {
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      cache: "no-store",
      ...(key ? { headers: { apikey: key } } : {}),
    });
    return res.ok;
  } catch (e) {
    console.error("health auth probe failed:", e instanceof Error ? e.message : "unknown");
    return false;
  }
}

const PUBLIC_HEALTH_CACHE = { "cache-control": "public, s-maxage=60, stale-while-revalidate=300" };
const NO_STORE = { "cache-control": "no-store" };

/** Lightweight DB + Auth probe with 20s cache; CRON_SECRET bypasses cache for live keep-alive checks. */
export async function GET(request?: Request) {
  const secret = process.env.CRON_SECRET;
  const bypass = Boolean(secret && request?.headers.get("authorization") === `Bearer ${secret}`);
  const now = Date.now();
  if (!bypass && cached && now < cached.until) {
    return NextResponse.json(cached.body, {
      status: cached.status,
      headers: cached.status === 200 ? PUBLIC_HEALTH_CACHE : NO_STORE,
    });
  }

  const [dbOk, authOk] = await Promise.all([probeDb(), probeAuth()]);
  const ok = dbOk && authOk;
  const body: HealthBody = { ok, db: dbOk, auth: authOk, ts: new Date().toISOString() };
  const status = ok ? 200 : 503;
  cached = { body, status, until: Date.now() + CACHE_TTL_MS };
  return NextResponse.json(body, {
    status,
    headers: !bypass && status === 200 ? PUBLIC_HEALTH_CACHE : NO_STORE,
  });
}
