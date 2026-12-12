import { describe, expect, it, vi } from "vitest";

const { sharedWithPages, curriculumOptions, createClient } = vi.hoisted(() => ({
  sharedWithPages: vi.fn(),
  curriculumOptions: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/lib/regulations/store", () => ({ sharedWithPages }));
vi.mock("@/lib/curriculum/store", () => ({ options: curriculumOptions }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));

import { GET as getCurriculumOptions } from "@/app/api/curriculum/options/route";
import { getOptionalUser } from "@/lib/auth";
import { retrievalFor } from "@/lib/rag/server";

describe("graceful degradation when DB or Auth is down", () => {
  it("retrievalFor falls back to bundled CMU corpus when DB throws", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    sharedWithPages.mockRejectedValueOnce(new Error("db down"));

    const res = await retrievalFor("มหาวิทยาลัยเชียงใหม่", []);
    expect(res).not.toBeNull();
    expect(res?.lexical).toBe(false);
    errSpy.mockRestore();
  });

  it("retrievalFor falls back to privateDocs when DB throws for non-CMU university", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    sharedWithPages.mockRejectedValueOnce(new Error("db down"));

    const res = await retrievalFor("มหาวิทยาลัยมหิดล", [
      { id: "priv-1", title: "Private Doc", kind: "regulation", url: "", pages: [{ page: 1, text: "ข้อ 1 ทดสอบ" }] },
    ]);
    expect(res).not.toBeNull();
    expect(res?.lexical).toBe(true);
    errSpy.mockRestore();
  });

  it("curriculum options route falls back to static TCAS options when DB throws", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    curriculumOptions.mockRejectedValueOnce(new Error("db down"));

    const res = await getCurriculumOptions(
      new Request("http://localhost/api/curriculum/options?university=" + encodeURIComponent("มหาวิทยาลัยเชียงใหม่")),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { options: string[] };
    expect(body.options.length).toBeGreaterThan(0);
    errSpy.mockRestore();
  });

  it("getOptionalUser returns null instead of throwing when Supabase auth fails", async () => {
    createClient.mockRejectedValueOnce(new Error("supabase unreachable"));
    await expect(getOptionalUser()).resolves.toBeNull();
  });
});
