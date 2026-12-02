"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { addReasonAction } from "@/app/actions";
import type { Reason } from "@/lib/constants";

/** 오답 이유 칩 + 그 자리에서 새 이유 추가 */
export function ReasonPicker({
  reasons: initial,
  value,
  onChange,
}: {
  reasons: Reason[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [reasons, setReasons] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // 숨긴 이유도 이미 선택돼 있으면 보여준다
  const visible = reasons.filter((r) => !r.hidden || r.id === value);

  const add = () =>
    start(async () => {
      const res = await addReasonAction(label);
      if (!res.ok) return setError(res.error);
      setReasons((list) => (list.some((r) => r.id === res.reason.id) ? list.map((r) => (r.id === res.reason.id ? res.reason : r)) : [...list, res.reason]));
      onChange(res.reason.id);
      setLabel("");
      setAdding(false);
      setError(null);
    });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visible.map((r) => {
        const on = value === r.id;
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => onChange(on ? "" : r.id)}
            className={`rounded-xl border px-3 py-1.5 text-[13px] transition ${
              on ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line bg-white text-ink hover:border-brand-line"
            }`}
          >
            {r.label}
          </button>
        );
      })}
      {adding ? (
        <span className="flex items-center gap-1">
          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                add();
              }
              if (e.key === "Escape") setAdding(false);
            }}
            placeholder="새 오답 이유"
            className="w-32 rounded-xl border border-brand px-2.5 py-1.5 text-[13px] outline-none"
          />
          <button type="button" disabled={pending} onClick={add} className="rounded-xl bg-brand px-2.5 py-1.5 text-[13px] font-semibold text-white">
            추가
          </button>
          <button type="button" onClick={() => setAdding(false)} className="px-1.5 text-[13px] text-muted">
            취소
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex items-center gap-1 rounded-xl border border-dashed border-line px-2.5 py-1.5 text-[13px] text-muted hover:border-brand hover:text-brand"
        >
          <Plus size={13} /> 직접 추가
        </button>
      )}
      {error && <span className="w-full text-xs text-red-600">{error}</span>}
    </div>
  );
}
