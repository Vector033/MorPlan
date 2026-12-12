import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { shares } from "@/db/schema";
import type { Section } from "@/lib/core/types";
import { SharedPlan } from "./shared-plan";

type LoadResult =
  | { status: "ok"; row: typeof shares.$inferSelect }
  | { status: "not_found" }
  | { status: "unavailable" };

async function load(id: string): Promise<LoadResult> {
  if (!/^[\w-]{10}$/.test(id)) return { status: "not_found" };
  try {
    const [row] = await db.select().from(shares).where(eq(shares.id, id));
    return row ? { status: "ok", row } : { status: "not_found" };
  } catch (e) {
    console.error("shared plan load failed:", e instanceof Error ? e.message : "unknown");
    return { status: "unavailable" };
  }
}

export async function generateMetadata({ params }: PageProps<"/s/[id]">): Promise<Metadata> {
  const res = await load((await params).id);
  if (res.status === "unavailable") return { title: "ระบบขัดข้องชั่วคราว", robots: { index: false } };
  if (res.status === "not_found") return { title: "ไม่พบตาราง", robots: { index: false } };
  return { title: `ตารางเรียน ${res.row.name} (${res.row.term})`, robots: { index: false } };
}

export default async function SharedPage({ params }: PageProps<"/s/[id]">) {
  const res = await load((await params).id);
  if (res.status === "not_found") notFound();
  if (res.status === "unavailable") {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-12">
        <div className="card w-full p-6">
          <p className="eyebrow">ตารางที่แชร์</p>
          <h1 className="mt-1 text-title font-bold">ระบบแสดงตารางที่แชร์ขัดข้องชั่วคราว</h1>
          <p className="mt-2 text-sm text-muted">
            เชื่อมต่อฐานข้อมูลไม่ได้ในขณะนี้ ลองรีเฟรชหน้าใหม่อีกครั้ง หรือกลับไปจัดตารางในเบราว์เซอร์ต่อได้ตามปกติ
          </p>
          <Link href="/" className="btn-primary mt-4 inline-flex">
            กลับไปหน้าจัดตาราง
          </Link>
        </div>
      </main>
    );
  }
  const { row } = res;
  return (
    <SharedPlan
      term={row.term}
      name={row.name}
      sections={row.sections as Section[]}
      createdAt={row.createdAt.toISOString()}
    />
  );
}
