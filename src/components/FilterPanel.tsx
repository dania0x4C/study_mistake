"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { filtersToQuery, SORT_OPTIONS, STATUS_OPTIONS, type Filters } from "@/lib/filters";
import { CategoryPicker, KindPicker } from "./CategoryPicker";
import { Card, inputCls } from "./ui";

export function FilterPanel({ filters, counts }: { filters: Filters; counts: Record<string, number> }) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(filters.q);
  const push = (patch: Partial<Filters>) => {
    const qs = filtersToQuery({ ...filters, ...patch });
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return (
    <Card className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          push({ q });
        }}
        className="relative"
      >
        <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="문제·해설·태그 검색 (Enter)" className={inputCls + " pl-9"} />
      </form>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-ink">과목</span>
          {filters.cats.length > 0 && (
            <button type="button" onClick={() => push({ cats: [] })} className="text-xs text-muted hover:text-brand">
              전체 해제
            </button>
          )}
        </div>
        <CategoryPicker value={filters.cats} onChange={(cats) => push({ cats })} counts={counts} />
      </div>
      <div>
        <span className="mb-2 block text-sm font-semibold text-ink">유형</span>
        <KindPicker value={filters.kinds} onChange={(kinds) => push({ kinds })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          <span className="mb-1.5 block font-semibold text-ink">상태</span>
          <select value={filters.status} onChange={(e) => push({ status: e.target.value as Filters["status"] })} className={inputCls}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-semibold text-ink">정렬</span>
          <select value={filters.sort} onChange={(e) => push({ sort: e.target.value as Filters["sort"] })} className={inputCls}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={filters.includeAi} onChange={(e) => push({ includeAi: e.target.checked })} className="accent-[#2f6fed]" />
        AI 생성 변형 문제 포함
      </label>
    </Card>
  );
}
