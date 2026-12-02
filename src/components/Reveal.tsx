"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

/** 내용을 가려 두었다가 눌러서 펼치는 마스킹 블록 */
export function Reveal({ label, children, defaultOpen = false }: { label: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-line">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-ink hover:text-brand"
      >
        {label}
        <span className="flex items-center gap-1 text-xs font-medium text-muted">
          {open ? <EyeOff size={15} /> : <Eye size={15} />}
          {open ? "가리기" : "보기"}
        </span>
      </button>
      {open ? (
        <div className="border-t border-line px-5 py-4">{children}</div>
      ) : (
        <div className="mx-5 mb-4 h-10 rounded-xl bg-[repeating-linear-gradient(135deg,#eef3fb_0_8px,#f7f9fd_8px_16px)]" />
      )}
    </div>
  );
}
