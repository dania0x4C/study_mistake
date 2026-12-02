"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, LayoutDashboard, ListChecks, PlayCircle, PlusCircle } from "lucide-react";

const NAV = [
  { href: "/", label: "대시보드", icon: LayoutDashboard },
  { href: "/problems", label: "문제 목록", icon: ListChecks },
  { href: "/quiz", label: "퀴즈", icon: PlayCircle },
  { href: "/stats", label: "통계", icon: BarChart3 },
  { href: "/problems/new", label: "문제 등록", icon: PlusCircle },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/problems") return pathname.startsWith("/problems") && pathname !== "/problems/new";
  return pathname.startsWith(href);
}

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav className="flex w-24 shrink-0 flex-col items-center gap-2 border-r border-line bg-white py-8 md:w-28">
      <Link href="/" className="mb-8 text-center text-[15px] font-bold leading-tight text-brand">
        오답
        <br />
        노트
      </Link>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link key={href} href={href} className="group flex w-full flex-col items-center gap-1.5 py-2">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                active
                  ? "bg-brand text-white shadow-[0_8px_18px_-6px_rgb(47_111_237/0.7)]"
                  : "bg-brand-soft text-brand group-hover:bg-brand-line"
              }`}
            >
              <Icon size={20} strokeWidth={2} />
            </span>
            <span className={`text-[12px] ${active ? "font-semibold text-brand" : "text-muted"}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
