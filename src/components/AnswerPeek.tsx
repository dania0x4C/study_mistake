"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** 목록에서 정답만 살짝 펼쳐보기 */
export function AnswerPeek({ answer, detail }: { answer: string; detail?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
          open ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:border-brand-line hover:text-brand"
        }`}
      >
        {open ? <EyeOff size={13} /> : <Eye size={13} />} 정답
      </button>
      {open ? (
        <span className="text-sm font-semibold text-brand">
          {answer}
          {detail && <span className="ml-1.5 font-normal text-ink">{detail}</span>}
        </span>
      ) : (
        <span className="h-5 w-24 rounded-md bg-[repeating-linear-gradient(135deg,#eef3fb_0_6px,#f7f9fd_6px_12px)]" />
      )}
    </span>
  );
}
