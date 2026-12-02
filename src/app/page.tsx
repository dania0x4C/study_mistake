import Link from "next/link";
import { BookOpen, PlayCircle, Plus } from "lucide-react";
import { StudyCalendar, WeeklyBars } from "@/components/charts";
import { Badge, Card, CardTitle, EmptyState, LinkButton, ProblemBadges, ProgressBar } from "@/components/ui";
import { categoryLabel, isNcs } from "@/lib/constants";
import { loadAll, sortItems } from "@/lib/data";
import { listInbox } from "@/lib/inbox";
import { activityByDate, categoryStats, dailyStats, overview } from "@/lib/stats";
import { previewText } from "@/lib/text";

export default function Dashboard() {
  const { items, errors } = loadAll();
  const o = overview(items);
  const due = sortItems(items.filter((i) => i.status.isDue), "due");
  const recent = sortItems(items, "recent").slice(0, 8);
  const cats = categoryStats(items).filter((c) => c.total > 0);
  const now = new Date();
  const inboxCount = listInbox().length;

  return (
    <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
      {/* 왼쪽: 오늘의 복습 큐 */}
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl leading-tight font-bold text-ink">
            오늘의
            <br />
            대시보드
          </h1>
          <p className="mt-1 text-sm text-muted">
            {now.getMonth() + 1}월 {now.getDate()}일 · 복습 대기열
          </p>
        </div>
        <div className="space-y-2">
          {due.length === 0 && <EmptyState>오늘 복습할 문제가 없습니다</EmptyState>}
          {due.slice(0, 7).map(({ problem: p, status: s }, i) => (
            <Link
              key={p.id}
              href={`/problems/${p.id}`}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] transition hover:border-brand ${
                i === 0 ? "border-brand bg-white font-semibold text-ink" : "border-line bg-white/70 text-muted"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <BookOpen size={14} className={i === 0 ? "text-brand" : ""} />
                <span className="truncate">
                  {categoryLabel(p.category)} · {p.id.split("-").at(-1)}
                </span>
              </span>
              <span className="shrink-0 text-[11px]">{s.reviews === 0 ? "첫 복습" : s.overdueDays > 0 ? `${s.overdueDays}일 밀림` : "오늘"}</span>
            </Link>
          ))}
          {due.length > 7 && <p className="text-center text-xs text-muted">외 {due.length - 7}개</p>}
        </div>
        <div className="space-y-2 border-t border-line pt-5">
          <LinkButton href="/quiz/play?n=20" className="w-full">
            <PlayCircle size={16} /> 오늘 복습 시작
          </LinkButton>
          <LinkButton href="/problems/new" variant="secondary" className="w-full">
            <Plus size={16} /> 틀린 문제 등록
          </LinkButton>
        </div>
        <Card>
          <CardTitle>최근 7일 풀이</CardTitle>
          <WeeklyBars rows={dailyStats(items, 7)} />
        </Card>
      </div>

      {/* 오른쪽 */}
      <div className="min-w-0 space-y-6">
        {errors.length > 0 && (
          <div className="rounded-2xl bg-red-50 px-5 py-3 text-sm text-red-700">
            읽지 못한 문제 파일이 {errors.length}개 있습니다. <Link href="/problems" className="underline">문제 목록</Link>에서 확인하세요.
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,300px)_1fr]">
          <Card>
            <CardTitle>
              {now.getFullYear()}년 {now.getMonth() + 1}월
            </CardTitle>
            <StudyCalendar activity={activityByDate(items)} />
          </Card>
          <Card className="relative overflow-hidden">
            <div className="absolute -top-8 -right-8 h-40 w-40 rounded-full bg-brand-soft" />
            <div className="absolute right-10 bottom-6 h-16 w-16 rounded-full bg-brand-soft/70" />
            <div className="relative">
              <h2 className="text-2xl font-bold text-ink">오늘도 한 문제씩!</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink">
                복습할 문제가 <b className="text-brand">{o.due}개</b> 있어요.
                <br />
                지금까지 {o.total}문제 중 <b>{o.graduated}개</b>를 졸업했고, 재풀이 오답률은{" "}
                <b>{o.wrongRate == null ? "-" : `${Math.round(o.wrongRate * 100)}%`}</b>입니다.
              </p>
              {o.due > 20 && (
                <p className="mt-3 text-xs text-muted">
                  밀린 복습이 {o.due}개입니다. 하루 20문제씩 &quot;오늘의 믹스&quot;로 풀면 약 {Math.ceil(o.due / 12)}일 안에 정리됩니다 (복습 60% + 약점·와일드카드 40%).
                </p>
              )}
              {inboxCount > 0 && (
                <p className="mt-3 text-sm text-[#b85a1f]">
                  등록 대기 {inboxCount}개 · Claude Code에게 &quot;inbox 처리해&quot;라고 하면 정리해서 등록합니다.
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <LinkButton href="/quiz/play?n=20">복습 시작</LinkButton>
                <LinkButton href="/quiz" variant="secondary">
                  퀴즈 조건 고르기
                </LinkButton>
              </div>
            </div>
          </Card>
        </div>

        <Card>
          <CardTitle right={<Link href="/problems" className="text-xs text-muted hover:text-brand">전체 보기 →</Link>}>최근 등록한 오답</CardTitle>
          {recent.length === 0 ? (
            <EmptyState>아직 등록한 문제가 없습니다</EmptyState>
          ) : (
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
              {recent.map(({ problem: p, status: s }, i) => (
                <Link
                  key={p.id}
                  href={`/problems/${p.id}`}
                  className={`flex w-44 shrink-0 flex-col gap-2 rounded-2xl border p-4 transition hover:border-brand ${
                    i === 0 ? "border-2 border-brand" : "border-line"
                  }`}
                >
                  <ProblemBadges category={p.category} kind={p.kind} aiGenerated={p.aiGenerated} />
                  <p className="line-clamp-3 text-[13px] font-medium text-ink">{previewText(p.question, 70)}</p>
                  <span className="mt-auto text-[11px] text-muted">
                    {p.createdAt.slice(5)} · {s.reviews ? `오답률 ${Math.round((s.wrongRate ?? 0) * 100)}%` : "아직 재풀이 전"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle right={<Link href="/stats" className="text-xs text-muted hover:text-brand">통계 →</Link>}>과목별 숙련도</CardTitle>
          {cats.length === 0 ? (
            <EmptyState>문제를 등록하면 과목별 숙련도가 표시됩니다</EmptyState>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {cats.map((c) => (
                <Link key={c.id} href={`/problems?cat=${c.id}`} className="flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-brand-line">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${isNcs(c.id) ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>
                    {isNcs(c.id) ? "NCS" : "전공"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-ink">{c.label}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        {c.total}문제 · 졸업 {c.graduated}
                        {c.due > 0 && <Badge>복습 {c.due}</Badge>}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ProgressBar value={c.mastery} />
                      <span className="w-9 text-right text-xs font-semibold text-ink">{Math.round(c.mastery * 100)}%</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted">숙련도는 헷갈림 없이 맞힐수록 올라가고, 틀리면 내려갑니다 (모두 졸업하면 100%).</p>
        </Card>
      </div>
    </div>
  );
}
