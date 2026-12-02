import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, PlayCircle } from "lucide-react";
import { InlineMarkdown, Markdown } from "@/components/Markdown";
import { DeleteProblemButton } from "@/components/ProblemActions";
import { Reveal } from "@/components/Reveal";
import { Badge, Card, CardTitle, ChoiceNum, LinkButton, ProblemBadges } from "@/components/ui";
import { answerNumbers, decodeAnswer, formatAnswer } from "@/lib/answers";
import { formatSec, isNcs, reasonLabelOf, timeBucket } from "@/lib/constants";
import { getProblemWithStatus, loadAll } from "@/lib/data";
import { getPattern } from "@/lib/notes";
import { loadReasons } from "@/lib/reasons";
import { ymd } from "@/lib/srs";
import { timeDistribution } from "@/lib/stats";

function TimeCell({ sec, ncs }: { sec: number | null | undefined; ncs: boolean }) {
  if (sec == null) return <>-</>;
  return (
    <span className="whitespace-nowrap">
      {formatSec(sec)}
      {ncs && <span className="ml-1.5 text-xs text-muted">[{timeBucket(sec).label}]</span>}
    </span>
  );
}

export default async function ProblemPage({ params }: PageProps<"/problems/[id]">) {
  const { id } = await params;
  const data = getProblemWithStatus(id);
  if (!data) notFound();
  const { problem: p, status: s, attempts } = data;
  const ncs = isNcs(p.category);
  const correctNums = answerNumbers(p.answer);
  const reasons = loadReasons();
  // 처음 기록 + 재풀이 시간을 구간별로
  const times = [p.initial?.timeSec, ...attempts.map((a) => a.timeSec)].filter((t): t is number => t != null);
  const dist = timeDistribution(times);
  const pattern = p.pattern ? getPattern(p.pattern) : null;
  const all = loadAll().items.map((i) => i.problem);
  const variants = all.filter((x) => x.variantOf === p.id);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/problems" className="text-sm text-muted hover:text-brand">
              ← 목록
            </Link>
            <h1 className="text-2xl font-bold text-ink">{p.id}</h1>
            <ProblemBadges category={p.category} kind={p.kind} aiGenerated={p.aiGenerated} />
          </div>
          <div className="flex gap-2">
            <LinkButton href={`/quiz/play?ids=${p.id}`} variant="primary">
              <PlayCircle size={15} /> 다시 풀기
            </LinkButton>
            <LinkButton href={`/problems/${p.id}/edit`} variant="secondary">
              <Pencil size={15} /> 수정
            </LinkButton>
            <DeleteProblemButton id={p.id} />
          </div>
        </div>

        <Card>
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {p.source && <span>출처: {p.source}</span>}
            <span>등록 {p.createdAt}</span>
            {p.tags.map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </div>
          <Markdown>{p.question}</Markdown>
          {p.format === "choice" && (
            <ol className="mt-5 space-y-2">
              {p.choices!.map((c, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-line px-4 py-2.5 text-[15px]">
                  <ChoiceNum n={i + 1} />
                  <span>
                    <InlineMarkdown>{c}</InlineMarkdown>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Reveal label="정답">
          <p className="text-lg font-bold text-brand">{formatAnswer(p.answer)}</p>
          {p.format === "choice" && (
            <ul className="mt-2 space-y-1 text-sm text-ink">
              {correctNums.map((n) => (
                <li key={n} className="flex items-center gap-2">
                  <ChoiceNum n={n} tone="solid" /> <InlineMarkdown>{p.choices![n - 1]}</InlineMarkdown>
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        <Reveal label="해설">
          {p.explanation ? (
            <Markdown>{p.explanation}</Markdown>
          ) : (
            <p className="text-sm text-muted">아직 해설이 없습니다. Claude Code에게 &quot;{p.id} 해설 써줘&quot;라고 요청하세요.</p>
          )}
        </Reveal>

        {p.sourceImages?.length ? (
          <Reveal label={`원본 스크린샷 (${p.sourceImages.length}장)`}>
            <div className="space-y-3">
              {p.sourceImages.map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f} src={`/api/images/${encodeURIComponent(f)}`} alt="원본" className="max-w-full rounded-xl border border-line" />
              ))}
            </div>
          </Reveal>
        ) : null}

        <Reveal label={`내 오답 기록 (처음 + 재풀이 ${attempts.length}회)`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">언제</th>
                  <th className="py-2 pr-3 font-medium">고른 답</th>
                  <th className="py-2 pr-3 font-medium">결과</th>
                  <th className="py-2 pr-3 font-medium">시간</th>
                  <th className="py-2 pr-3 font-medium">헷갈린 선지</th>
                  <th className="py-2 font-medium">이유 / 메모</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {p.initial && (
                  <tr className="align-top">
                    <td className="py-2.5 pr-3 whitespace-nowrap">처음 ({p.createdAt})</td>
                    <td className="py-2.5 pr-3">{formatAnswer(p.initial.myAnswer)}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone="wrong">오답</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <TimeCell sec={p.initial.timeSec} ncs={ncs} />
                    </td>
                    <td className="py-2.5 pr-3">{p.initial.confusedWith?.length ? `${p.initial.confusedWith.join(", ")}번` : "-"}</td>
                    <td className="py-2.5">
                      {p.initial.reason && <b className="mr-1.5">{reasonLabelOf(reasons, p.initial.reason)}</b>}
                      {p.initial.memo}
                    </td>
                  </tr>
                )}
                {attempts.map((a) => (
                  <tr key={a.id} className="align-top">
                    <td className="py-2.5 pr-3 whitespace-nowrap">{ymd(new Date(a.answeredAt))}</td>
                    <td className="py-2.5 pr-3">{formatAnswer(decodeAnswer(a.myAnswer))}</td>
                    <td className="py-2.5 pr-3">{a.correct ? <Badge tone="ok">정답</Badge> : <Badge tone="wrong">오답</Badge>}</td>
                    <td className="py-2.5 pr-3">
                      <TimeCell sec={a.timeSec} ncs={ncs} />
                    </td>
                    <td className="py-2.5 pr-3">
                      {a.confused.length ? `${a.confused.join(", ")}번` : a.confidence === "unsure" ? "헷갈림" : "-"}
                    </td>
                    <td className="py-2.5">
                      {a.reason && <b className="mr-1.5">{reasonLabelOf(reasons, a.reason)}</b>}
                      {a.memo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!p.initial && !attempts.length && <p className="py-3 text-sm text-muted">기록이 없습니다.</p>}
          </div>
        </Reveal>
      </div>

      <div className="space-y-6">
        <Card>
          <CardTitle>학습 상태</CardTitle>
          <dl className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-muted">재풀이 오답률</dt>
                <dd className="mt-0.5 text-xl font-bold text-ink">
                  {s.wrongRate == null ? "-" : `${Math.round(s.wrongRate * 100)}%`}
                  <span className="ml-1 text-xs font-normal text-muted">
                    {s.reviews}회 중 {s.wrong}회
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-muted">다음 복습</dt>
                <dd className="mt-0.5 text-xl font-bold">
                  {s.graduated ? <span className="text-ok">졸업</span> : s.isDue ? <span className="text-brand">오늘</span> : <span className="text-ink">{ymd(s.due).slice(5)}</span>}
                </dd>
              </div>
            </div>
            {ncs ? (
              <div>
                <dt className="text-muted">
                  풀이 시간 분포 TOP 5 <span className="text-xs">({times.length}회)</span>
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {dist.length === 0 && <span className="font-semibold text-ink">-</span>}
                  {dist.map((b, i) => (
                    <span
                      key={b.id}
                      className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                        b.id === "over" ? "bg-red-100 text-red-700" : i === 0 ? "bg-brand text-white" : "bg-brand-soft text-brand"
                      }`}
                    >
                      {b.label} 구간 {b.count}회
                    </span>
                  ))}
                </dd>
              </div>
            ) : (
              <div>
                <dt className="text-muted">최근 결과</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {s.lastCorrect == null ? "-" : s.lastCorrect ? "정답" : "오답"}
                  {s.lastAt && <span className="ml-1 text-xs font-normal text-muted">{ymd(new Date(s.lastAt))}</span>}
                </dd>
              </div>
            )}
            <div className="border-t border-line pt-4">
              <dt className="text-muted">출제 패턴</dt>
              <dd className="mt-0.5 font-semibold text-ink">{pattern ? pattern.title : <span className="font-normal text-muted">분석 전</span>}</dd>
              {p.variantOf && (
                <dd className="mt-1.5 text-xs text-muted">
                  AI 변형 · 원본{" "}
                  <Link href={`/problems/${p.variantOf}`} className="font-mono text-brand hover:underline">
                    {p.variantOf}
                  </Link>
                </dd>
              )}
              {variants.length > 0 && (
                <dd className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  변형
                  {variants.map((v) => (
                    <Link key={v.id} href={`/problems/${v.id}`} className="rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-brand">
                      {v.id}
                    </Link>
                  ))}
                </dd>
              )}
            </div>
          </dl>
        </Card>

        <div className="rounded-3xl border border-dashed border-line p-5 text-xs leading-relaxed text-muted">
          해설 수정·정답 확인·변형 문제는 Claude Code에게 바로 말하세요.
          <br />
          예: <b className="text-ink">&quot;{p.id} 해설 더 쉽게 고쳐줘&quot;</b>, <b className="text-ink">&quot;{p.id} 변형 문제 만들어줘&quot;</b>
        </div>
      </div>
    </div>
  );
}
