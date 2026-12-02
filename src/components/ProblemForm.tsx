"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ClipboardEvent } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { saveProblemAction, type ProblemInput } from "@/app/actions";
import { answerNumbers } from "@/lib/answers";
import { CATEGORIES, GROUPS, KINDS, TIME_BUCKETS, isNcs, type ConfidenceId, type Reason } from "@/lib/constants";
import type { Problem } from "@/lib/schema";
import { Markdown } from "./Markdown";
import { ReasonPicker } from "./ReasonPicker";
import { Card, btn, inputCls, labelCls } from "./ui";

type Draft = {
  category: string;
  kind: string;
  format: "choice" | "short";
  question: string;
  choices: string[];
  correctNums: number[];
  shortAnswer: string;
  explanation: string;
  source: string;
  tags: string;
  init: {
    nums: number[];
    /** 헷갈렸던 선지 */
    confused: number[];
    text: string;
    timeSec: string;
    confidence: string;
    reason: string;
    memo: string;
  };
};

function toDraft(p?: Problem): Draft {
  return {
    category: p?.category ?? "",
    kind: p?.kind ?? "general",
    format: p?.format ?? "choice",
    question: p?.question ?? "",
    choices: p?.choices ?? ["", "", "", ""],
    correctNums: p && p.format === "choice" ? answerNumbers(p.answer) : [],
    shortAnswer: p && typeof p.answer === "string" ? p.answer : "",
    explanation: p?.explanation ?? "",
    source: p?.source ?? "",
    tags: p?.tags.join(", ") ?? "",
    init: {
      nums: answerNumbers(p?.initial?.myAnswer),
      confused: p?.initial?.confusedWith ?? [],
      text: typeof p?.initial?.myAnswer === "string" ? p.initial.myAnswer : "",
      timeSec: p?.initial?.timeSec != null ? String(p.initial.timeSec) : "",
      confidence: p?.initial?.confidence ?? "",
      reason: p?.initial?.reason ?? "",
      memo: p?.initial?.memo ?? "",
    },
  };
}

function numsToAnswer(nums: number[]) {
  const s = [...nums].sort((a, b) => a - b);
  return s.length === 1 ? s[0] : s;
}

function toInput(d: Draft, id?: string): ProblemInput {
  const choices = d.choices.map((c) => c.trim());
  const myAnswer =
    d.format === "choice" ? (d.init.nums.length ? numsToAnswer(d.init.nums) : undefined) : d.init.text.trim() || undefined;
  return {
    id,
    category: d.category as ProblemInput["category"],
    kind: d.kind as ProblemInput["kind"],
    format: d.format,
    choices: d.format === "choice" ? choices : undefined,
    answer: d.format === "choice" ? numsToAnswer(d.correctNums) : d.shortAnswer.trim(),
    source: d.source.trim() || undefined,
    tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean),
    aiGenerated: false,
    question: d.question,
    explanation: d.explanation,
    initial: {
      myAnswer,
      timeSec: d.init.timeSec ? Number(d.init.timeSec) : undefined,
      // 확신도 입력칸은 없앰: 헷갈린 선지를 고르면 '애매', 아니면 기존 값 유지
      confidence: (d.init.confused.length ? "unsure" : d.init.confidence || undefined) as ConfidenceId | undefined,
      reason: d.init.reason || undefined,
      memo: d.init.memo.trim() || undefined,
      confusedWith: d.format === "choice" && d.init.confused.length ? [...d.init.confused].sort((a, b) => a - b) : undefined,
    },
  };
}

function validate(d: Draft): string | null {
  if (!d.category) return "과목을 선택하세요";
  if (!d.question.trim()) return "문제 본문을 입력하세요";
  if (d.format === "choice") {
    if (d.choices.filter((c) => c.trim()).length < 2) return "선지를 2개 이상 입력하세요";
    if (d.choices.some((c) => !c.trim())) return "빈 선지가 있습니다 (지우거나 채워 주세요)";
    if (!d.correctNums.length) return "정답 선지를 체크하세요";
  } else if (!d.shortAnswer.trim()) return "정답을 입력하세요";
  return null;
}

async function uploadImage(file: File, prefix: string) {
  const fd = new FormData();
  fd.set("file", file);
  fd.set("prefix", prefix);
  const res = await fetch("/api/images", { method: "POST", body: fd });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "업로드 실패");
  return json.url as string;
}

function MarkdownField({
  label,
  value,
  onChange,
  imagePrefix,
  rows = 8,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  imagePrefix: string;
  rows?: number;
  placeholder?: string;
}) {
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const insertImage = async (file: File, el?: HTMLTextAreaElement | null) => {
    setBusy(true);
    try {
      const url = await uploadImage(file, imagePrefix);
      const md = `![](${url})`;
      const pos = el?.selectionStart ?? value.length;
      onChange(`${value.slice(0, pos)}${pos && value[pos - 1] !== "\n" ? "\n" : ""}${md}\n${value.slice(pos)}`);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (file) {
      e.preventDefault();
      insertImage(file, e.currentTarget);
    }
  };
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className={labelCls + " mb-0"}>{label}</span>
        <div className="flex items-center gap-3 text-xs text-muted">
          <label className="flex cursor-pointer items-center gap-1 hover:text-brand">
            <ImagePlus size={14} /> {busy ? "업로드 중…" : "이미지"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && insertImage(e.target.files[0])}
            />
          </label>
          <button type="button" onClick={() => setPreview((v) => !v)} className="hover:text-brand">
            {preview ? "편집" : "미리보기"}
          </button>
        </div>
      </div>
      {preview ? (
        <div className="min-h-32 rounded-xl border border-line p-4">
          <Markdown>{value || "_(비어 있음)_"}</Markdown>
        </div>
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={onPaste}
          rows={rows}
          placeholder={placeholder}
          className={`${inputCls} font-mono text-[13px] leading-relaxed`}
        />
      )}
      <p className="mt-1 text-xs text-muted">Markdown 지원 · 스크린샷은 여기에 바로 붙여넣기(⌘V)</p>
    </div>
  );
}

function Chips<T extends string>({
  options,
  value,
  onChange,
  allowEmpty = true,
}: {
  options: readonly { id: T; label: string }[];
  value: string;
  onChange: (v: string) => void;
  allowEmpty?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(on && allowEmpty ? "" : o.id)}
            className={`rounded-xl border px-3 py-1.5 text-[13px] transition ${
              on ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line bg-white text-ink hover:border-brand-line"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProblemForm({ problem, reasons }: { problem?: Problem; reasons: Reason[] }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => toDraft(problem));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [imagePrefix] = useState(() => problem?.id ?? `new-${Date.now().toString(36)}`);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setInit = <K extends keyof Draft["init"]>(k: K, v: Draft["init"][K]) => setD((x) => ({ ...x, init: { ...x.init, [k]: v } }));
  const ncs = isNcs(d.category);
  // 정답이 하나인 문제는 내가 고른 답도 하나만
  const singlePick = d.correctNums.length <= 1;

  const submit = (another: boolean) => {
    const err = validate(d);
    if (err) return setError(err);
    setError(null);
    start(async () => {
      // 폼에 없는 필드(AI 생성 여부, 패턴, 원본)는 기존 값을 유지
      const res = await saveProblemAction({
        ...toInput(d, problem?.id),
        aiGenerated: problem?.aiGenerated ?? false,
        pattern: problem && problem.category === d.category ? problem.pattern : undefined,
        sourceImages: problem?.sourceImages,
        variantOf: problem?.variantOf,
      });
      if (!res.ok) return setError(res.error);
      if (another) {
        setSaved(res.id);
        // 과목·유형·출처는 유지하고 나머지 비우기 (연속 등록용)
        setD((x) => ({ ...toDraft(), category: x.category, kind: x.kind, format: x.format, source: x.source }));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push(`/problems/${res.id}`);
      }
    });
  };

  const toggleNum = (list: number[], n: number) => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n]);
  const removeChoice = (i: number) => {
    const n = i + 1;
    const shift = (list: number[]) => list.filter((x) => x !== n).map((x) => (x > n ? x - 1 : x));
    setD((x) => ({
      ...x,
      choices: x.choices.filter((_, j) => j !== i),
      correctNums: shift(x.correctNums),
      init: { ...x.init, nums: shift(x.init.nums), confused: shift(x.init.confused) },
    }));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {saved && (
          <div className="rounded-2xl bg-ok-soft px-5 py-3 text-sm text-ok">
            <b>{saved}</b> 저장했습니다. 다음 문제를 입력하세요.{" "}
            <a href={`/problems/${saved}`} className="underline">
              방금 문제 보기
            </a>
          </div>
        )}
        <Card>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelCls}>과목</label>
              <select value={d.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
                <option value="">선택</option>
                {GROUPS.map((g) => (
                  <optgroup key={g.id} label={g.label}>
                    {CATEGORIES.filter((c) => c.group === g.id).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>유형</label>
              <Chips options={KINDS} value={d.kind} onChange={(v) => set("kind", v)} allowEmpty={false} />
            </div>
          </div>
          <div className="mt-5">
            <MarkdownField
              label="문제"
              value={d.question}
              onChange={(v) => set("question", v)}
              imagePrefix={imagePrefix}
              placeholder={"문제 본문\n\n코드는 ```c ... ``` 로 감싸기"}
            />
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <span className={labelCls + " mb-0"}>정답</span>
            <Chips
              options={[
                { id: "choice", label: "객관식" },
                { id: "short", label: "단답형" },
              ]}
              value={d.format}
              onChange={(v) => set("format", v as Draft["format"])}
              allowEmpty={false}
            />
          </div>
          {d.format === "choice" ? (
            <div className="space-y-2">
              {d.choices.map((c, i) => {
                const n = i + 1;
                const on = d.correctNums.includes(n);
                return (
                  <div key={i} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => set("correctNums", toggleNum(d.correctNums, n))}
                      title="정답으로 표시"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-semibold transition ${
                        on ? "border-brand bg-brand text-white" : "border-line text-muted hover:border-brand-line"
                      }`}
                    >
                      {n}
                    </button>
                    <input
                      value={c}
                      onChange={(e) => set("choices", d.choices.map((x, j) => (j === i ? e.target.value : x)))}
                      placeholder={`선지 ${n}`}
                      className={inputCls}
                    />
                    <button type="button" onClick={() => removeChoice(i)} className="p-2 text-muted hover:text-red-500" title="선지 삭제">
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
              <div className="flex items-center justify-between pt-1">
                <button type="button" onClick={() => set("choices", [...d.choices, ""])} className={btn.ghost + " px-0"}>
                  <Plus size={15} /> 선지 추가
                </button>
                <span className="text-xs text-muted">번호를 눌러 정답 표시 (여러 개 가능)</span>
              </div>
            </div>
          ) : (
            <input value={d.shortAnswer} onChange={(e) => set("shortAnswer", e.target.value)} placeholder="정답" className={inputCls} />
          )}
        </Card>

        <Card>
          <MarkdownField
            label="해설"
            value={d.explanation}
            onChange={(v) => set("explanation", v)}
            imagePrefix={imagePrefix}
            rows={10}
            placeholder="비워 두고 Claude Code에게 '해설 써줘'라고 요청해도 됩니다"
          />
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <h3 className="mb-4 font-bold text-ink">처음 틀렸을 때 기록</h3>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>내가 고른 답</label>
              {d.format === "choice" ? (
                <div className="flex flex-wrap gap-1.5">
                  {d.choices.map((_, i) => {
                    const n = i + 1;
                    const on = d.init.nums.includes(n);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setInit("nums", singlePick ? (on ? [] : [n]) : toggleNum(d.init.nums, n))}
                        className={`h-9 w-9 rounded-xl border text-sm font-semibold ${
                          on ? "border-wrong bg-wrong-soft text-[#b85a1f]" : "border-line text-muted hover:border-brand-line"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input value={d.init.text} onChange={(e) => setInit("text", e.target.value)} className={inputCls} />
              )}
            </div>
            {d.format === "choice" && (
              <div>
                <label className={labelCls}>
                  헷갈렸던 선지 <span className="font-normal text-muted">(여러 개 가능)</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {d.choices.map((_, i) => {
                    const n = i + 1;
                    const on = d.init.confused.includes(n);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setInit("confused", toggleNum(d.init.confused, n))}
                        className={`h-9 w-9 rounded-xl border border-dashed text-sm font-semibold ${
                          on ? "border-amber-400 bg-amber-50 text-amber-700" : "border-line text-muted hover:border-brand-line"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div>
              <label className={labelCls}>걸린 시간 {ncs ? "" : <span className="font-normal text-muted">(선택)</span>}</label>
              {ncs && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {TIME_BUCKETS.map((b) => {
                    const sec = b.max === Infinity ? 200 : b.max;
                    const on = d.init.timeSec === String(sec);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setInit("timeSec", on ? "" : String(sec))}
                        className={`rounded-xl border px-2.5 py-1.5 text-[13px] ${
                          on ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line text-ink hover:border-brand-line"
                        }`}
                      >
                        {b.max === Infinity ? b.label : `~${b.label}`}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={d.init.timeSec}
                  onChange={(e) => setInit("timeSec", e.target.value)}
                  placeholder="초"
                  className={inputCls + " w-28"}
                />
                <span className="text-sm text-muted">초 (정확히 알면 직접 입력)</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>오답 이유</label>
              <ReasonPicker reasons={reasons} value={d.init.reason} onChange={(v) => setInit("reason", v)} />
            </div>
            <div>
              <label className={labelCls}>메모</label>
              <textarea
                value={d.init.memo}
                onChange={(e) => setInit("memo", e.target.value)}
                rows={3}
                placeholder="왜 그 답을 골랐는지"
                className={inputCls}
              />
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 font-bold text-ink">추가 정보</h3>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>출처</label>
              <input value={d.source} onChange={(e) => set("source", e.target.value)} placeholder="예: 2024 한국전력공사 기출" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>태그</label>
              <input value={d.tags} onChange={(e) => set("tags", e.target.value)} placeholder="쉼표로 구분: 페이징, 가상메모리" className={inputCls} />
            </div>
          </div>
        </Card>

        <div className="sticky bottom-4 space-y-2 rounded-3xl bg-white/90 p-4 shadow-[var(--shadow-card)] backdrop-blur">
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button type="button" disabled={pending} onClick={() => submit(false)} className={btn.primary + " w-full"}>
            {pending ? "저장 중…" : problem ? "수정 저장" : "저장"}
          </button>
          {!problem && (
            <button type="button" disabled={pending} onClick={() => submit(true)} className={btn.secondary + " w-full"}>
              저장하고 다음 문제 입력
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
