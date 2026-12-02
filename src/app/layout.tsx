import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/Sidebar";
import "katex/dist/katex.min.css";
import "./globals.css";

// 로컬 파일/DB를 요청마다 새로 읽는다
export const dynamic = "force-dynamic";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "오답노트",
  description: "공기업 NCS·전산 전공 오답노트",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full p-4 md:p-6">
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1400px] overflow-hidden rounded-[32px] bg-white/60 shadow-[var(--shadow-card)]">
          <Sidebar />
          <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
