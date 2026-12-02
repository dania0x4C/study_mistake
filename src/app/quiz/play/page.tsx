import { QuizPlayer } from "@/components/QuizPlayer";
import { applyFilters, loadAll, type ProblemWithStatus } from "@/lib/data";
import { parseFilters } from "@/lib/filters";
import { loadReasons } from "@/lib/reasons";
import { buildMix } from "@/lib/scheduler";

// 출제 방식: ids=다시 풀기 / mode=filter=목록 조건 그대로 / 그 외=오늘의 믹스
export default async function QuizPlayPage({ searchParams }: PageProps<"/quiz/play">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const { items } = loadAll();
  const n = Math.max(1, Math.min(200, Number(one(sp.n)) || 20));
  const f = parseFilters(sp);
  let list: ProblemWithStatus[];
  let title: string;
  let note: string | undefined;

  const ids = one(sp.ids)?.split(",").filter(Boolean);
  if (ids?.length) {
    list = ids.map((id) => items.find((i) => i.problem.id === id)).filter((x): x is ProblemWithStatus => !!x);
    title = "다시 풀기";
  } else if (one(sp.mode) === "filter") {
    list = applyFilters(items, f).slice(0, n);
    title = "목록 조건";
  } else {
    const mix = buildMix(applyFilters(items, { ...f, status: "all" }), n);
    list = mix.list;
    title = "오늘의 믹스";
    note =
      `복습 ${mix.breakdown.due} · 약점 ${mix.breakdown.weak} · 와일드카드 ${mix.breakdown.wild}` +
      (mix.backlog > mix.breakdown.due ? ` (밀린 복습 ${mix.backlog}개 중 일부를 가중치 무작위로 뽑음)` : "");
  }

  return (
    <QuizPlayer
      key={list.map((i) => i.problem.id).join(",")}
      problems={list.map((i) => i.problem)}
      title={title}
      note={note}
      reasons={loadReasons()}
    />
  );
}
