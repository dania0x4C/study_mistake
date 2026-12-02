"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Sparkles, X } from "lucide-react";
import { Card, btn, inputCls } from "./ui";

const MEMO_EXAMPLE = `예시)
3번 골랐음, 2번이랑 헷갈림
1분 50초 걸림
교착상태 4조건이랑 비선점 개념 헷갈림
해설에 '선점/비선점 스케줄링' 차이도 같이 넣어줘`;

/** 빠른 등록: 스크린샷 + 자유 메모만 → inbox/ 에 저장, 분류·해설·정답 정리는 Claude Code가 */
export function QuickCapture() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);

  const add = (list: File[]) => {
    const imgs = list.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return;
    setFiles((v) => [...v, ...imgs]);
    setPreviews((v) => [...v, ...imgs.map((f) => URL.createObjectURL(f))]);
    setSaved(false);
  };
  const remove = (i: number) => {
    URL.revokeObjectURL(previews[i]);
    setFiles((v) => v.filter((_, j) => j !== i));
    setPreviews((v) => v.filter((_, j) => j !== i));
  };

  // 화면 어디서든 ⌘V로 스크린샷 붙여넣기
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      // 다른 입력칸이 이미 처리했거나, 이 화면이 숨겨져 있으면(직접 입력 탭) 무시
      if (e.defaultPrevented || !rootRef.current?.offsetParent) return;
      const imgs = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (imgs.length) {
        e.preventDefault();
        add(imgs);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  const save = () =>
    start(async () => {
      const fd = new FormData();
      fd.set("memo", memo);
      files.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/inbox", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) return setError(json.error ?? "저장 실패");
      previews.forEach((u) => URL.revokeObjectURL(u));
      setFiles([]);
      setPreviews([]);
      setMemo("");
      setError(null);
      setSaved(true);
      router.refresh();
    });

  return (
    <Card>
      <div
        ref={rootRef}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add([...e.dataTransfer.files]);
        }}
        className="rounded-2xl border-2 border-dashed border-brand-line bg-brand-soft/40 p-6"
      >
        {previews.length === 0 ? (
          <div className="py-6 text-center">
            <ImagePlus className="mx-auto text-brand" size={28} />
            <p className="mt-2 text-sm font-semibold text-ink">스크린샷을 붙여넣기(⌘V) 하거나 여기로 끌어다 놓으세요</p>
            <p className="mt-1 text-xs text-muted">한 장에 여러 문제가 있거나, 문제·해설이 여러 장이어도 괜찮아요</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {previews.map((u, i) => (
              <div key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="h-40 rounded-xl border border-line bg-white object-contain" />
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white"
                  title="빼기"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
        <label className="mt-4 inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-brand">
          <ImagePlus size={14} /> 파일에서 고르기
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && add([...e.target.files])} />
        </label>
      </div>

      <label className="mt-5 mb-1.5 block text-sm font-semibold text-ink">
        메모 <span className="font-normal text-muted">— 아는 것만 자유롭게 (고른 답, 헷갈린 선지, 걸린 시간, 틀린 이유, 넣고 싶은 용어·해설)</span>
      </label>
      <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={6} placeholder={MEMO_EXAMPLE} className={inputCls} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending} onClick={save} className={btn.primary + " px-6"}>
          <Sparkles size={15} /> {pending ? "저장 중…" : "등록 대기에 넣기"}
        </button>
        {error && <span className="text-sm text-red-600">{error}</span>}
        {saved && (
          <span className="text-sm text-ok">
            저장했어요. 다 넣었으면 Claude Code에게 <b>&quot;inbox 처리해&quot;</b>라고 말하세요.
          </span>
        )}
      </div>
    </Card>
  );
}
