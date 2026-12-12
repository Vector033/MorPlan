import { describe, expect, it } from "vitest";
import { answerQuestion } from "./answer";
import { LEXICAL_THRESHOLD, RAG_STRATEGY } from "./config";
import { loadDocs, loadPages } from "./corpus";
import type { Embedder } from "./embed";
import { MemoryDenseStore, Retrieval } from "./retrieve";

// Matches EXAMPLES in src/app/ask/ask-form.tsx — keep in sync so portfolio demos never hit "ไม่พบ".
const ASK_EXAMPLES = [
  "ถอนวิชาแบบได้ W ได้ถึงวันไหน",
  "ภาคฤดูร้อนลงทะเบียนได้กี่หน่วยกิต",
  "ต้องเข้าเรียนกี่เปอร์เซ็นต์ถึงมีสิทธิ์สอบ",
  "ลงทะเบียนได้มากที่สุดเทอมละกี่หน่วยกิต",
];

const unusedEmbedder: Embedder = {
  model: "unused",
  async embed() {
    throw new Error("BM25 only");
  },
};

describe("production BM25 sample questions", () => {
  const retrieval = new Retrieval(loadPages(), loadDocs(), unusedEmbedder, new MemoryDenseStore([]));

  it.each(ASK_EXAMPLES)("answers %s with at least one citation", async (question) => {
    const ans = await answerQuestion(question, retrieval, {
      strategy: RAG_STRATEGY,
      threshold: LEXICAL_THRESHOLD,
      signal: "coverage",
      retriever: "bm25",
      llm: null,
      university: "มหาวิทยาลัยเชียงใหม่",
    });
    expect(ans.status).toBe("answered");
    expect(ans.citations.length).toBeGreaterThan(0);
  });
});
