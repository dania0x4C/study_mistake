import Link from "next/link";
import { Card, CardTitle, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { loadReasons } from "@/lib/reasons";
import { categoryStats, ncsTimeStats, overview, reasonStats } from "@/lib/stats";

const pct = (x: number | null) => (x == null ? "-" : `${Math.round(x * 100)}%`);

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </Card>
  );
}

export default function StatsPage() {
  const { items } = loadAll();
  const o = overview(items);
  const cats = categoryStats(items).filter((c) => c.total > 0);
  const reasons = reasonStats(items, loadReasons());
  const maxReason = Math.max(1, ...reasons.map((r) => r.total));
  const buckets = ncsTimeStats(items);
  const maxBucket = Math.max(1, ...buckets.map((b) => b.total));

  return (
    <>
      <PageHeader title="통계" sub="오답률은 재풀이 기록만으로 계산합니다 (처음 틀린 기록 제외)." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="전체 문제" value={o.total} sub={`졸업 ${o.graduated}개`} />
        <Stat label="오늘 복습" value={o.due} />
        <Stat label="재풀이 횟수" value={o.reviews} />
        <Stat label="재풀이 오답률" value={pct(o.wrongRate)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle>과목별</CardTitle>
          {cats.length === 0 ? (
            <EmptyState>데이터가 없습니다</EmptyState>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 font-medium">과목</th>
                  <th className="py-2 text-right font-medium">문제</th>
                  <th className="py-2 text-right font-medium">재풀이</th>
                  <th className="py-2 text-right font-medium">오답률</th>
                  <th className="w-40 py-2 pl-4 font-medium">숙련도</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cats.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5">
                      <Link href={`/problems?cat=${c.id}`} className="font-semibold text-ink hover:text-brand">
                        {c.label}
                      </Link>
                      <span className="ml-1.5 text-xs text-muted">{c.group === "ncs" ? "NCS" : "전공"}</span>
                    </td>
                    <td className="py-2.5 text-right">{c.total}</td>
                    <td className="py-2.5 text-right">{c.reviews}</td>
                    <td className="py-2.5 text-right font-semibold">{pct(c.wrongRate)}</td>
                    <td className="py-2.5 pl-4">
                      <ProgressBar value={c.mastery} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card>
          <CardTitle>오답 이유</CardTitle>
          <div className="mb-3 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-wrong" /> 처음 틀렸을 때
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand" /> 재풀이
            </span>
          </div>
          <div className="space-y-3">
            {reasons.map((r) => (
              <div key={r.id} className="grid grid-cols-[120px_1fr_40px] items-center gap-3 text-sm" title={`처음 ${r.initial} · 재풀이 ${r.review}`}>
                <span className="text-ink">{r.label}</span>
                <div className="flex h-3 gap-[2px]">
                  {r.initial > 0 && <div className="rounded-l-[4px] bg-wrong" style={{ width: `${(r.initial / maxReason) * 100}%` }} />}
                  {r.review > 0 && (
                    <div className={`bg-brand ${r.initial ? "" : "rounded-l-[4px]"} rounded-r-[4px]`} style={{ width: `${(r.review / maxReason) * 100}%` }} />
                  )}
                  {r.total === 0 && <div className="w-full rounded-full bg-brand-soft" />}
                </div>
                <span className="text-right font-semibold text-ink">{r.total}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardTitle>NCS 풀이 시간 구간</CardTitle>
          <p className="-mt-2 mb-4 text-xs text-muted">막대 = 처음 틀린 기록(시간 입력한 것) + 퀴즈 재풀이 기록 수 · 정답률은 재풀이 기준</p>
          <div className="grid grid-cols-7 gap-3">
            {buckets.map((b) => (
              <div key={b.id} className="flex flex-col items-center gap-2" title={`${b.label}: 처음 오답 ${b.initialWrong}회, 재풀이 ${b.reviews}회 중 정답 ${b.correct}회`}>
                <span className="h-4 text-xs font-semibold text-ink">{b.total || ""}</span>
                <div className="flex h-28 w-full max-w-[28px] items-end">
                  <div className="w-full rounded-t-[4px] bg-brand" style={{ height: `${(b.total / maxBucket) * 100}%`, minHeight: b.total ? 4 : 0 }} />
                </div>
                <span className="text-xs text-muted">{b.id === "over" ? b.label : `~${b.label}`}</span>
                <span className="text-xs font-semibold text-ink">{b.reviews ? `정답 ${pct(b.correct / b.reviews)}` : "-"}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
