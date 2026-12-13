import type { Metadata, Viewport } from "next";
import { Anuphan } from "next/font/google";
import { GlobalAskDrawer } from "@/components/planner/ask-drawer";
import { WorkspaceProvider } from "@/components/planner/workspace-context";
import { AuthSessionProvider } from "@/components/session-provider";
import { SiteBackdrop } from "@/components/site-backdrop";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Loopless Thai with a clean Latin: friendly at small sizes, still crisp for codes and times.
const anuphan = Anuphan({ variable: "--font-anuphan", subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "MorPlan · จัดตารางเรียน", template: "%s · MorPlan" },
  description:
    "จัดตารางเรียนแบบลากวาง เตือนเวลาเรียนและวันสอบชน เทียบหลายแผน ดูหลักสูตร และถามระเบียบการศึกษาพร้อมอ้างอิงหน้าเอกสาร (ไม่ใช่ระบบทางการ)",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f4f3f9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-24 sm:pb-0">
        <AuthSessionProvider>
          <SiteHeader />
          <WorkspaceProvider>
            <SiteBackdrop />
            <div className="relative z-10 flex flex-1 flex-col">{children}</div>
            <GlobalAskDrawer />
          </WorkspaceProvider>
        </AuthSessionProvider>
        <footer className="relative z-10 mt-10 border-t border-line bg-white px-4 py-6 text-xs text-muted">
          <div className="mx-auto grid max-w-7xl gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-baseline sm:gap-8">
            <p className="font-bold text-ink">
              Mor<span className="text-accent">Plan</span>
            </p>
            <p>
              <strong className="font-semibold text-ink">
                ไม่ใช่ระบบทางการ<span className="whitespace-nowrap">ของมหาวิทยาลัยใดๆ</span>
              </strong>{" "}
              โปรเจกต์ของนักศึกษา ข้อมูลอาจผิดพลาด{" "}
              <span className="inline-block">ตรวจสอบกับประกาศทางการอีกครั้งเสมอ</span>
            </p>
            <a href="/about" className="link whitespace-nowrap">
              แหล่งข้อมูลและความเป็นส่วนตัว
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
