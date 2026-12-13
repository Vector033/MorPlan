import type { Metadata } from "next";
import { connection } from "next/server";
import { CompareView } from "./compare-view";

export const metadata: Metadata = { title: "เทียบแผน" };

export default async function ComparePage() {
  await connection();
  return <CompareView />;
}
