"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlayCircle } from "lucide-react";
import { filtersToQuery } from "@/lib/filters";
import { CategoryPicker, KindPicker } from "./CategoryPicker";
import { Card, CardTitle, btn, inputCls } from "./ui";

export function QuizSetup({ counts, dueCounts }: { counts: Record<string, number>; dueCounts: Record<string, number> }) {
  const router = useRouter();
  const [cats, setCats] = useState<string[]>([]);
  const [kinds, setKinds] = useState<string[]>([]);
  const [n, setN] = useState(20);
  const [ai, setAi] = useState(true);

  const pick = (src: Record<string, number>) =>
    Object.entries(src).reduce((s, [k, v]) => (cats.length === 0 || cats.includes(k) ? s + v : s), 0);

  const start = () => {
    const qs = new URLSearchParams(filtersToQuery({ cats, kinds, includeAi: ai }));
    qs.set("n", String(n));
    router.push(`/quiz/play?${qs}`);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <Card>
        <CardTitle right={cats.length > 0 && <button onClick={() => setCats([])} className="text-xs text-muted hover:text-brand">전체 해제</button>}>
          과목 <span className="text-sm font-normal text-muted">(아무것도 안 고르면 전체)</span>
        </CardTitle>
        <CategoryPicker value={cats} onChange={setCats} counts={counts} />
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-ink">유형</h3>
          <KindPicker value={kinds} onChange={setKinds} />
        </div>
      </Card>
      <div className="space-y-6">
        <Card>
          <CardTitle>오늘의 믹스</CardTitle>
          <p className="text-sm leading-relaxed text-muted">
            복습할 문제 60% · 아직 약한 문제 25% · 나머지에서 무작위 15%를 섞어서 냅니다. 오래 밀린 문제일수록 잘 뽑히지만 매번 순서는 달라집니다.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <label className="shrink-0 text-sm font-semibold whitespace-nowrap text-ink">문제 수</label>
            <div className="w-24">
              <input type="number" min={1} max={200} value={n} onChange={(e) => setN(Number(e.target.value))} className={inputCls} />
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} className="accent-[#2f6fed]" />
            AI 변형 문제 포함
          </label>
        </Card>
        <div className="rounded-3xl bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="mb-3 text-sm text-muted">
            선택한 과목: 문제 <b className="text-ink">{pick(counts)}</b>개 · 오늘 복습 <b className="text-brand">{pick(dueCounts)}</b>개
          </p>
          <button type="button" onClick={start} className={btn.primary + " w-full py-3"}>
            <PlayCircle size={17} /> 퀴즈 시작
          </button>
        </div>
      </div>
    </div>
  );
}
