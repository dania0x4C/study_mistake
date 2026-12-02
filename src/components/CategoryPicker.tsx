"use client";

import { useEffect, useRef } from "react";
import { CATEGORIES, GROUPS, KINDS } from "@/lib/constants";

function GroupCheckbox({ checked, indeterminate, onChange }: { checked: boolean; indeterminate: boolean; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input ref={ref} type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 accent-[#2f6fed]" />;
}

/** 과목 체크박스 트리. 아무것도 안 고르면 '전체'로 취급한다. counts를 주면 과목 옆에 문제 수 표시. */
export function CategoryPicker({
  value,
  onChange,
  counts,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  counts?: Record<string, number>;
}) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="space-y-3">
      {GROUPS.map((g) => {
        const ids = CATEGORIES.filter((c) => c.group === g.id).map((c) => c.id as string);
        const n = ids.filter((id) => value.includes(id)).length;
        const toggleGroup = () =>
          onChange(n === ids.length ? value.filter((x) => !ids.includes(x)) : [...new Set([...value, ...ids])]);
        return (
          <div key={g.id}>
            <label className="mb-1.5 flex cursor-pointer items-center gap-2 text-sm font-bold text-ink">
              <GroupCheckbox checked={n === ids.length} indeterminate={n > 0 && n < ids.length} onChange={toggleGroup} />
              {g.label}
            </label>
            <div className="flex flex-wrap gap-1.5 pl-6">
              {CATEGORIES.filter((c) => c.group === g.id).map((c) => {
                const on = value.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[13px] transition ${
                      on ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line bg-white text-ink hover:border-brand-line"
                    }`}
                  >
                    <input type="checkbox" checked={on} onChange={() => toggle(c.id)} className="h-3.5 w-3.5 accent-[#2f6fed]" />
                    {c.label}
                    {counts && <span className="text-xs font-normal text-muted">{counts[c.id] ?? 0}</span>}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function KindPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {KINDS.map((k) => {
        const on = value.includes(k.id);
        return (
          <button
            key={k.id}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== k.id) : [...value, k.id])}
            className={`rounded-xl border px-3 py-1.5 text-[13px] transition ${
              on ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line bg-white text-ink hover:border-brand-line"
            }`}
          >
            {k.label}
          </button>
        );
      })}
    </div>
  );
}
