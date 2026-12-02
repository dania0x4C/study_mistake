"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, CircleHelp, Clock, XCircle } from "lucide-react";
import { recordAttemptAction } from "@/app/actions";
import { answerNumbers, formatAnswer, isCorrect } from "@/lib/answers";
import {
  NCS_TIME_LIMIT_SEC,
  TIME_OVER_REASON,
  formatSec,
  isNcs,
  timeBucket,
  type ConfidenceId,
  type Reason,
} from "@/lib/constants";
import type { Answer, Problem } from "@/lib/schema";
import { timeDistribution } from "@/lib/stats";
import { InlineMarkdown, Markdown } from "./Markdown";
import { Reveal } from "./Reveal";
import { ReasonPicker } from "./ReasonPicker";
import { Badge, Card, ChoiceNum, ProblemBadges, btn, inputCls } from "./ui";

type Result = { id: string; correct: boolean; timeSec: number; confidence: ConfidenceId; timedOut: boolean; confused: number[] };

// 시간 구간별 색 (빠름 → 느림)
const BUCKET_TONE: Record<string, string> = {
  "30s": "bg-ok-soft text-ok",
  "1m": "bg-ok-soft text-ok",
  "1m30s": "bg-brand-soft text-brand",
  "2m": "bg-brand-soft text-brand",
  "2m30s": "bg-wrong-soft text-[#b85a1f]",
  "3m": "bg-wrong-soft text-[#b85a1f]",
  over: "bg-red-100 text-red-700",
};

function Timer({ start, stopped, ncs }: { start: number; stopped: number | null; ncs: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (stopped) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [stopped]);
  const sec = Math.max(0, ((stopped ?? now) - start) / 1000);
  const b = timeBucket(sec);
  const over = ncs && sec > NCS_TIME_LIMIT_SEC;
  return (
    <div className="flex items-center gap-2 text-sm">
      <Clock size={16} className={over ? "text-red-600" : "text-muted"} />
      <span suppressHydrationWarning className={`font-mono text-base font-semibold tabular-nums ${over ? "text-red-600" : "text-ink"}`}>
        {formatSec(sec)}
      </span>
      {ncs && (
        <span suppressHydrationWarning className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${BUCKET_TONE[b.id]}`}>
          {over ? "3분 초과 · 오답 처리" : `${b.label} 구간`}
        </span>
      )}
    </div>
  );
}

export function QuizPlayer({ problems, title, reasons, note }: { problems: Problem[]; title: string; reasons: Reason[]; note?: string }) {
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [start, setStart] = useState(() => Date.now());
  const [stopped, setStopped] = useState<number | null>(null);
  const [nums, setNums] = useState<number[]>([]);
  const [confused, setConfused] = useState<number[]>([]);
  const [text, setText] = useState("");
  const [confidence, setConfidence] = useState<ConfidenceId | null>(null);
  /** 단답형용 헷갈림 표시 (객관식은 선지별 헷갈림 표시를 씀) */
  const [unsure, setUnsure] = useState(false);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [reason, setReason] = useState("");
  const [memo, setMemo] = useState("");
  const [pending, startTransition] = useTransition();
  const textRef = useRef<HTMLInputElement>(null);

  // 서버 렌더 시각이 아니라 화면이 뜬 순간부터 잰다
  useEffect(() => {
    setStart(Date.now()); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const p = problems[idx];
  const done = idx >= problems.length;
  const multi = p?.format === "choice" && answerNumbers(p.answer).length > 1;
  const revealed = stopped !== null;

  const pick = useCallback(
    (n: number) => {
      setNums((v) => (multi ? (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]) : v.includes(n) ? [] : [n]));
      // 답으로 고른 선지는 헷갈림 표시에서 뺀다
      if (!multi) setConfused((v) => v.filter((x) => x !== n));
    },
    [multi],
  );
  const toggleConfused = useCallback((n: number) => {
    setConfused((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));
  }, []);

  const given = useCallback((): Answer | undefined => {
    if (!p) return undefined;
    if (p.format === "short") return text.trim() || undefined;
    if (!nums.length) return undefined;
    const s = [...nums].sort((a, b) => a - b);
    return s.length === 1 ? s[0] : s;
  }, [p, nums, text]);

  // 제출은 버튼 하나. 헷갈림 표시가 있으면 '애매', 없으면 '확실'로 기록
  const submit = useCallback(
    () => {
      if (!p || revealed) return;
      if (given() === undefined && !confirm("답을 고르지 않았습니다. 모름으로 제출할까요?")) return;
      const now = Date.now();
      const over = isNcs(p.category) && (now - start) / 1000 > NCS_TIME_LIMIT_SEC;
      const hesitant = p.format === "choice" ? confused.length > 0 : unsure;
      setStopped(now);
      setConfidence(hesitant ? "unsure" : "sure");
      setTimedOut(over);
      setCorrect(!over && isCorrect(p.answer, given()));
      if (over && reasons.some((r) => r.id === TIME_OVER_REASON)) setReason(TIME_OVER_REASON);
    },
    [p, revealed, given, start, reasons, confused, unsure],
  );

  const next = useCallback(() => {
    if (!p || !revealed || correct === null || !confidence) return;
    const timeSec = Math.round(((stopped ?? Date.now()) - start) / 100) / 10;
    const needReason = !correct;
    const conf = p.format === "choice" ? confused : [];
    startTransition(async () => {
      await recordAttemptAction({
        problemId: p.id,
        myAnswer: given(),
        correct,
        timeSec,
        confidence,
        reason: needReason ? reason || null : null,
        memo: needReason ? memo : null,
        confused: conf,
      });
      setResults((r) => [...r, { id: p.id, correct, timeSec, confidence, timedOut, confused: conf }]);
      setIdx((i) => i + 1);
      setNums([]);
      setConfused([]);
      setText("");
      setConfidence(null);
      setUnsure(false);
      setCorrect(null);
      setTimedOut(false);
      setReason("");
      setMemo("");
      setStopped(null);
      setStart(Date.now());
    });
  }, [p, revealed, correct, confidence, stopped, start, given, reason, memo, confused, timedOut]);

  // 키보드: 1~9 선지 선택, Shift+숫자 헷갈림 표시, Enter = 다음 (결과 화면)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      if (!p) return;
      const m = e.code.match(/^(?:Digit|Numpad)([1-9])$/);
      if (!revealed && p.format === "choice" && m) {
        const n = Number(m[1]);
        if (n <= p.choices!.length) {
          if (e.shiftKey) toggleConfused(n);
          else pick(n);
        }
      }
      if (e.key === "Enter") {
        // 포커스된 버튼(선지/다음)이 Enter로 같이 눌리지 않게 막는다
        e.preventDefault();
        if (revealed) next();
        else submit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p, revealed, pick, toggleConfused, next, submit]);

  useEffect(() => {
    if (p?.format === "short" && !revealed) textRef.current?.focus();
  }, [p, revealed]);

  if (problems.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-muted">조건에 맞는 문제가 없습니다.</p>
        <Link href="/quiz" className={btn.primary + " mt-4"}>
          조건 다시 고르기
        </Link>
      </Card>
    );
  }

  if (done) {
    const ok = results.filter((r) => r.correct).length;
    const total = results.reduce((s, r) => s + r.timeSec, 0);
    const ncsTimes = results.filter((_, i) => isNcs(problems[i].category)).map((r) => r.timeSec);
    const dist = timeDistribution(ncsTimes);
    return (
      <Card>
        <h2 className="text-2xl font-bold text-ink">퀴즈 완료</h2>
        <p className="mt-1 text-muted">
          {results.length}문제 중 <b className="text-brand">{ok}개</b> 정답 · 총 {formatSec(total)}
        </p>
        {dist.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="mr-1 text-muted">NCS 시간 분포 TOP 5</span>
            {dist.map((b, i) => (
              <span
                key={b.id}
                className={`rounded-lg px-2 py-1 font-semibold ${
                  b.id === "over" ? "bg-red-100 text-red-700" : i === 0 ? "bg-brand text-white" : "bg-brand-soft text-brand"
                }`}
              >
                {b.label} {b.count}
              </span>
            ))}
          </div>
        )}
        <ul className="mt-6 divide-y divide-line">
          {results.map((r, i) => {
            const prob = problems[i];
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                {r.correct ? <CheckCircle2 size={18} className="text-ok" /> : <XCircle size={18} className="text-wrong" />}
                <Link href={`/problems/${r.id}`} className="font-mono text-brand hover:underline">
                  {r.id}
                </Link>
                <ProblemBadges category={prob.category} kind={prob.kind} />
                <span className="text-muted">{formatSec(r.timeSec)}</span>
                {isNcs(prob.category) && !r.timedOut && <Badge tone="muted">{timeBucket(r.timeSec).label}</Badge>}
                {r.confidence === "unsure" && r.confused.length === 0 && <Badge tone="muted">헷갈림</Badge>}
                {r.confused.length > 0 && <Badge tone="muted">헷갈림 {r.confused.join(", ")}번</Badge>}
                {r.timedOut && <Badge tone="wrong">3분 초과</Badge>}
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex gap-2">
          <Link href="/quiz" className={btn.primary}>
            새 퀴즈
          </Link>
          <Link href="/" className={btn.secondary}>
            대시보드
          </Link>
        </div>
      </Card>
    );
  }

  const correctNums = answerNumbers(p.answer);
  const ncs = isNcs(p.category);
  const needReason = revealed && !correct;
  const answeredRight = revealed && isCorrect(p.answer, given());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-muted">{title}</span>
          <span className="text-sm text-ink">
            <b>{idx + 1}</b> / {problems.length}
          </span>
          <ProblemBadges category={p.category} kind={p.kind} aiGenerated={p.aiGenerated} />
        </div>
        <Timer key={p.id} start={start} stopped={stopped} ncs={ncs} />
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-brand-soft">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(idx / problems.length) * 100}%` }} />
      </div>
      {note && idx === 0 && !revealed && <p className="text-xs text-muted">{note}</p>}

      <Card>
        <Markdown>{p.question}</Markdown>
        {multi && !revealed && <p className="mt-3 text-sm font-semibold text-brand">정답이 여러 개입니다. 모두 고르세요.</p>}
        {p.format === "choice" ? (
          <ol className="mt-5 space-y-2">
            {p.choices!.map((c, i) => {
              const n = i + 1;
              const picked = nums.includes(n);
              const isAns = correctNums.includes(n);
              const conf = confused.includes(n);
              let tone = picked ? "border-brand bg-brand-soft" : conf ? "border-amber-300 border-dashed bg-amber-50/60" : "border-line hover:border-brand-line";
              if (revealed) {
                tone = isAns ? "border-ok bg-ok-soft" : picked ? "border-wrong bg-wrong-soft" : conf ? "border-amber-300 border-dashed" : "border-line opacity-70";
              }
              return (
                <li key={i} className={`flex items-stretch rounded-xl border transition ${tone}`}>
                  <button
                    type="button"
                    disabled={revealed}
                    onClick={() => pick(n)}
                    className="flex flex-1 items-center gap-3 px-4 py-3 text-left text-[15px]"
                  >
                    <ChoiceNum n={n} tone={revealed ? (isAns ? "solid" : picked ? "wrong" : "muted") : picked ? "brand" : "muted"} />
                    <span className="flex-1">
                      <InlineMarkdown>{c}</InlineMarkdown>
                    </span>
                    {revealed && isAns && <CheckCircle2 size={18} className="text-ok" />}
                  </button>
                  {(!revealed || conf) && (
                    <button
                      type="button"
                      disabled={revealed}
                      onClick={() => toggleConfused(n)}
                      title="헷갈리는 선지로 표시 (Shift+숫자)"
                      className={`flex items-center gap-1 border-l border-line px-3 text-xs ${
                        conf ? "font-semibold text-amber-700" : "text-muted hover:text-amber-700"
                      }`}
                    >
                      <CircleHelp size={14} /> 헷갈림
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="mt-5 flex items-stretch gap-2">
            <input
              ref={textRef}
              value={text}
              disabled={revealed}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !revealed) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="답 입력 (Enter = 제출)"
              className={inputCls + " text-base"}
            />
            <button
              type="button"
              disabled={revealed}
              onClick={() => setUnsure((v) => !v)}
              title="확신이 없으면 표시"
              className={`flex shrink-0 items-center gap-1 rounded-xl border px-3 text-xs ${
                unsure ? "border-dashed border-amber-300 bg-amber-50 font-semibold text-amber-700" : "border-line text-muted hover:text-amber-700"
              }`}
            >
              <CircleHelp size={14} /> 헷갈림
            </button>
          </div>
        )}
      </Card>

      {!revealed ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={submit} className={btn.primary + " px-8"}>
            제출 (Enter)
          </button>
          <span className="text-xs text-muted">
            {p.format === "choice" ? "숫자키 = 답 선택 · Shift+숫자 = 헷갈림 표시 · " : ""}헷갈림을 표시하면 &apos;애매&apos;로 기록
            {ncs && " · NCS는 3분이 넘으면 오답 처리"}
          </span>
        </div>
      ) : (
        <Card className={correct ? "ring-2 ring-ok/30" : "ring-2 ring-wrong/40"}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-lg font-bold">
              {correct ? <CheckCircle2 className="text-ok" /> : <XCircle className="text-wrong" />}
              {correct ? "정답" : timedOut ? "시간 초과로 오답" : "오답"}
              <span className="ml-2 text-sm font-normal text-muted">정답: {formatAnswer(p.answer)}</span>
              {timedOut && answeredRight && <span className="text-sm font-normal text-muted">(답은 맞았지만 3분을 넘김)</span>}
            </div>
            {p.format === "short" && !timedOut && (
              <button type="button" onClick={() => setCorrect((v) => !v)} className={btn.ghost}>
                채점 바꾸기 ({correct ? "사실 틀렸음" : "사실 맞았음"})
              </button>
            )}
          </div>
          {correct && confidence === "unsure" && (
            <p className="mt-3 text-sm text-amber-700">
              {confused.length ? `헷갈린 선지(${confused.join(", ")}번)가 있어서` : "헷갈림 표시가 있어서"} 확실히 아는 것으로 치지 않고 복습 단계를 유지합니다.
            </p>
          )}

          {needReason && (
            <div className="mt-5 space-y-3 rounded-2xl bg-[#f7f9fd] p-4">
              <p className="text-sm font-semibold text-ink">왜 틀렸나요?</p>
              <ReasonPicker reasons={reasons} value={reason} onChange={setReason} />
              <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={2} placeholder="그 답을 고른 이유 (선택)" className={inputCls} />
            </div>
          )}

          {p.explanation && (
            <div className="mt-5 border-t border-line pt-5">
              <Markdown>{p.explanation}</Markdown>
            </div>
          )}

          {p.sourceImages?.length ? (
            <div className="mt-5">
              <Reveal label="원본 스크린샷">
                <div className="space-y-3">
                  {p.sourceImages.map((f) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={f} src={`/api/images/${encodeURIComponent(f)}`} alt="원본" className="max-w-full rounded-xl border border-line" />
                  ))}
                </div>
              </Reveal>
            </div>
          ) : null}

          <div className="mt-5 flex items-center justify-end gap-3">
            <Link href={`/problems/${p.id}`} target="_blank" className={btn.ghost}>
              상세 보기
            </Link>
            <button type="button" disabled={pending} onClick={next} className={btn.primary}>
              {idx + 1 < problems.length ? "다음 (Enter)" : "결과 보기"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}
