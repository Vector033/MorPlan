import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { limit, from, select } = vi.hoisted(() => {
  const limit = vi.fn();
  const from = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ from }));
  return { limit, from, select };
});

vi.mock("@/db", () => ({
  db: { select },
}));

import { GET } from "./route";

describe("GET /api/health", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  let nowMs = Date.parse("2026-12-01T00:00:00.000Z");

  beforeEach(() => {
    vi.useFakeTimers();
    nowMs += 60_000;
    vi.setSystemTime(nowMs);
    limit.mockReset();
    from.mockClear();
    select.mockClear();
    delete process.env.CRON_SECRET;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
  });

  it("returns 200 ok when DB and Auth respond and caches for 20s", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    globalThis.fetch = fetchMock;
    limit.mockResolvedValueOnce([{ id: "abc" }]);

    const first = await GET(new Request("http://localhost/api/health"));
    expect(first.status).toBe(200);
    expect(await first.json()).toMatchObject({ ok: true, db: true, auth: true });
    expect(limit).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second request within 20s hits cache without probing DB or Auth.
    vi.advanceTimersByTime(10_000);
    const second = await GET(new Request("http://localhost/api/health"));
    expect(second.status).toBe(200);
    expect(limit).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("bypasses cache when CRON_SECRET bearer token matches", async () => {
    process.env.CRON_SECRET = "cron-secret-123";
    limit.mockResolvedValue([{ id: "abc" }]);

    await GET(new Request("http://localhost/api/health"));
    expect(limit).toHaveBeenCalledTimes(1);

    // Wrong bearer still uses cache.
    await GET(new Request("http://localhost/api/health", { headers: { authorization: "Bearer wrong" } }));
    expect(limit).toHaveBeenCalledTimes(1);

    // Matching CRON_SECRET forces live probe.
    await GET(new Request("http://localhost/api/health", { headers: { authorization: "Bearer cron-secret-123" } }));
    expect(limit).toHaveBeenCalledTimes(2);
  });

  it("returns 503 when the database probe fails", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.CRON_SECRET = "cron-secret-123";
    limit.mockRejectedValueOnce(new Error("connection refused"));

    const res = await GET(new Request("http://localhost/api/health", { headers: { authorization: "Bearer cron-secret-123" } }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, db: false, auth: true });
    errSpy.mockRestore();
  });

  it("returns 503 when the auth probe fails", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.CRON_SECRET = "cron-secret-123";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    globalThis.fetch = vi.fn().mockResolvedValue(new Response("down", { status: 503 }));
    limit.mockResolvedValueOnce([{ id: "abc" }]);

    const res = await GET(new Request("http://localhost/api/health", { headers: { authorization: "Bearer cron-secret-123" } }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, db: true, auth: false });
    errSpy.mockRestore();
  });
});
