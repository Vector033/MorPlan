import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getOptionalUser } = vi.hoisted(() => ({
  getOptionalUser: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getOptionalUser,
}));

import { GET } from "./route";

describe("GET /api/session", () => {
  beforeEach(() => {
    getOptionalUser.mockReset();
  });

  it("returns null immediately without touching Supabase when auth cookie is absent", async () => {
    const req = new NextRequest("http://localhost/api/session");
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ user: null });
    expect(getOptionalUser).not.toHaveBeenCalled();
  });

  it("checks getOptionalUser when sb-morplan-auth cookie is present", async () => {
    getOptionalUser.mockResolvedValueOnce({
      id: "u1",
      email: "student@example.ac.th",
      name: "Student",
    });
    const req = new NextRequest("http://localhost/api/session", {
      headers: { cookie: "sb-morplan-auth=token-abc" },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      user: { id: "u1", email: "student@example.ac.th", name: "Student" },
    });
    expect(getOptionalUser).toHaveBeenCalledTimes(1);
  });
});
