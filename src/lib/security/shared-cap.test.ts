import { beforeEach, describe, expect, it, vi } from "vitest";

const { selectResults, updateResults, deleteMock } = vi.hoisted(() => ({
  selectResults: [] as unknown[],
  updateResults: [] as unknown[],
  deleteMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => {
  const selectChain = {
    from: () => ({
      where: () => {
        const res = Promise.resolve(selectResults.shift() ?? []);
        return Object.assign(res, { limit: () => res });
      },
    }),
  };
  const updateChain = {
    set: () => ({
      where: () => ({
        returning: () => Promise.resolve(updateResults.shift() ?? []),
      }),
    }),
  };
  const deleteChain = {
    where: (...args: unknown[]) => {
      deleteMock(...args);
      return Promise.resolve([]);
    },
  };
  return {
    db: {
      select: () => selectChain,
      update: () => updateChain,
      delete: () => deleteChain,
    },
  };
});

import { confirm, MAX_SHARED_CURRICULA_PER_UNI } from "@/lib/curriculum/store";
import { confirmShared, MAX_SHARED_REGULATIONS_PER_UNI } from "@/lib/regulations/store";

describe("shared-table dedup and per-university caps", () => {
  beforeEach(() => {
    selectResults.length = 0;
    updateResults.length = 0;
    deleteMock.mockReset();
  });

  it("curricula confirm deduplicates normalized sourceUrl and cleans pending row", async () => {
    selectResults.push(
      [{ kind: "curriculum", uniKey: "cmu", sourceUrl: "https://cs.cmu.ac.th/plan#top", from: 64, to: null }],
      [{ id: "existing01", kind: "curriculum", sourceUrl: "https://cs.cmu.ac.th/plan" }],
    );
    await expect(confirm("pending001")).resolves.toBe("ok");
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(updateResults).toHaveLength(0);
  });

  it("curricula confirm enforces per-university shared cap", async () => {
    selectResults.push(
      [{ kind: "curriculum", uniKey: "cmu", sourceUrl: "https://cs.cmu.ac.th/new", from: 64, to: null }],
      Array.from({ length: MAX_SHARED_CURRICULA_PER_UNI }, (_, i) => ({
        id: `row-${i}`,
        kind: "curriculum",
        sourceUrl: `https://cs.cmu.ac.th/p/${i}`,
      })),
    );
    await expect(confirm("pending002")).resolves.toBe("cap");
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it("regulations confirmShared deduplicates normalized sourceUrl and enforces cap", async () => {
    selectResults.push(
      [{ uniKey: "cmu", sourceUrl: "https://reg.cmu.ac.th/r.pdf#page=2" }],
      [{ id: "reg001", sourceUrl: "https://reg.cmu.ac.th/r.pdf" }],
    );
    await expect(confirmShared("pending003")).resolves.toBe("ok");
    expect(deleteMock).toHaveBeenCalledTimes(1);

    deleteMock.mockReset();
    selectResults.push(
      [{ uniKey: "cmu", sourceUrl: "https://reg.cmu.ac.th/other.pdf" }],
      Array.from({ length: MAX_SHARED_REGULATIONS_PER_UNI }, (_, i) => ({
        id: `reg-${i}`,
        sourceUrl: `https://reg.cmu.ac.th/r/${i}.pdf`,
      })),
    );
    await expect(confirmShared("pending004")).resolves.toBe("cap");
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });
});
