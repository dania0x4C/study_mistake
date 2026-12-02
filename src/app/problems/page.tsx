import Link from "next/link";
import { PlayCircle, Plus } from "lucide-react";
import { FilterPanel } from "@/components/FilterPanel";
import { Badge, EmptyState, LinkButton, PageHeader, ProblemBadges } from "@/components/ui";
import { AnswerPeek } from "@/components/AnswerPeek";
import { answerNumbers, formatAnswer } from "@/lib/answers";
import { reasonLabelOf } from "@/lib/constants";
import { loadReasons } from "@/lib/reasons";
import { applyFilters, loadAll } from "@/lib/data";
import { filtersToQuery, parseFilters } from "@/lib/filters";
import { ymd } from "@/lib/srs";
import { previewText } from "@/lib/text";

export default async function ProblemsPage({ searchParams }: PageProps<"/problems">) {
  const filters = parseFilters(await searchParams);
  const { items, errors } = loadAll();
  const list = applyFilters(items, filters);
  const counts: Record<string, number> = {};
  for (const i of items) counts[i.problem.category] = (counts[i.problem.category] ?? 0) + 1;
  const qs = filtersToQuery(filters);
  const reasons = loadReasons();

  return (
    <>
      <PageHeader
        title="문제 목록"
        sub={`전체 ${items.length}개 중 ${list.length}개`}
        right={
          <div className="flex gap-2">
            <LinkButton href={`/quiz/play?mode=filter${qs ? `&${qs}` : ""}`} variant="secondary">
              <PlayCircle size={15} /> 이 조건으로 퀴즈
            </LinkButton>
            <LinkButton href="/problems/new">
              <Plus size={15} /> 문제 등록
            </LinkButton>
          </div>
        }
      />
      {errors.length > 0 && (
        <div className="mb-6 rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
          <b>읽지 못한 문제 파일 {errors.length}개</b> (Claude Code에게 &quot;pnpm gong validate 오류 고쳐줘&quot;라고 요청)
          <ul className="mt-1 list-disc pl-5">
            {errors.map((e) => (
              <li key={e.file}>
                {e.file}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <div className="xl:sticky xl:top-6 xl:self-start">
          <FilterPanel filters={filters} counts={counts} />
        </div>
        <div className="space-y-3">
          {list.length === 0 && <EmptyState>조건에 맞는 문제가 없습니다.</EmptyState>}
          {list.map(({ problem: p, status: s }) => (
            <div key={p.id} className="rounded-2xl border border-transparent bg-white p-5 shadow-[var(--shadow-card)] transition hover:border-brand-line">
              <Link href={`/problems/${p.id}`} className="block">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted">{p.id}</span>
                  <ProblemBadges category={p.category} kind={p.kind} aiGenerated={p.aiGenerated} />
                  {s.isDue && <Badge>오늘 복습</Badge>}
                </div>
                <p className="text-[15px] font-medium text-ink hover:text-brand">{previewText(p.question)}</p>
              </Link>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                  <span>
                    오답률 <b className="text-ink">{s.wrongRate == null ? "-" : `${Math.round(s.wrongRate * 100)}%`}</b> ({s.reviews}회)
                  </span>
                  <span>{s.graduated ? <b className="text-ok">졸업</b> : <>다음 복습 {s.isDue ? "오늘" : ymd(s.due)}</>}</span>
                  {p.initial?.reason && <span>처음 틀린 이유: {reasonLabelOf(reasons, p.initial.reason)}</span>}
                  {p.source && <span>{p.source}</span>}
                </div>
                <AnswerPeek
                  answer={formatAnswer(p.answer)}
                  detail={p.format === "choice" ? answerNumbers(p.answer).map((n) => p.choices![n - 1]).join(" / ") : undefined}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
