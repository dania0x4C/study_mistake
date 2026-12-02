import { QuizSetup } from "@/components/QuizSetup";
import { PageHeader } from "@/components/ui";
import { loadAll } from "@/lib/data";

export default function QuizPage() {
  const { items } = loadAll();
  const counts: Record<string, number> = {};
  const dueCounts: Record<string, number> = {};
  for (const { problem: p, status: s } of items) {
    counts[p.category] = (counts[p.category] ?? 0) + 1;
    if (s.isDue) dueCounts[p.category] = (dueCounts[p.category] ?? 0) + 1;
  }
  return (
    <>
      <PageHeader title="퀴즈" sub="과목을 골라 조합하세요. NCS 문제는 풀이 시간 구간이 함께 기록되고, 3분이 넘으면 오답 처리됩니다." />
      <QuizSetup counts={counts} dueCounts={dueCounts} />
    </>
  );
}
