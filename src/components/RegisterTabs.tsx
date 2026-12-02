"use client";

import { useState, type ReactNode } from "react";

/** 문제 등록: 빠른 등록(Claude가 정리) / 직접 입력 */
export function RegisterTabs({ quick, manual }: { quick: ReactNode; manual: ReactNode }) {
  const [tab, setTab] = useState<"quick" | "manual">("quick");
  return (
    <div>
      <div className="mb-6 inline-flex rounded-2xl bg-white p-1 shadow-[var(--shadow-card)]">
        {(
          [
            { id: "quick", label: "빠른 등록 · Claude가 정리" },
            { id: "manual", label: "직접 입력" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-brand text-white" : "text-muted hover:text-brand"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* 탭을 바꿔도 입력 중인 내용이 남도록 둘 다 렌더하고 숨긴다 */}
      <div hidden={tab !== "quick"}>{quick}</div>
      <div hidden={tab !== "manual"}>{manual}</div>
    </div>
  );
}
