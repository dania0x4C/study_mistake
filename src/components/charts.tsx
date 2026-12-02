import { ymd } from "@/lib/srs";

const DAY = ["일", "월", "화", "수", "목", "금", "토"];

/** 최근 7일 풀이 수: 정답(파랑) + 오답(주황) 누적 막대. 호버 시 숫자 툴팁. */
export function WeeklyBars({ rows }: { rows: { date: string; day: number; correct: number; wrong: number }[] }) {
  const max = Math.max(4, ...rows.map((r) => r.correct + r.wrong));
  const H = 120;
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand" /> 정답
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-wrong" /> 오답
        </span>
      </div>
      <div className="flex items-end justify-between gap-2" style={{ height: H + 36 }}>
        {rows.map((r) => {
          const total = r.correct + r.wrong;
          const hc = (r.correct / max) * H;
          const hw = (r.wrong / max) * H;
          return (
            <div key={r.date} className="group relative flex flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-[11px] font-semibold text-ink">{total || ""}</span>
              <div className="flex w-full max-w-[18px] flex-col justify-end gap-[2px]" style={{ height: H }}>
                {total === 0 && <div className="h-1 rounded-full bg-brand-soft" />}
                {r.wrong > 0 && <div className="rounded-t-[4px] bg-wrong" style={{ height: hw }} />}
                {r.correct > 0 && <div className={`bg-brand ${r.wrong ? "" : "rounded-t-[4px]"}`} style={{ height: hc }} />}
              </div>
              <span className={`mt-2 text-[11px] ${r.date === ymd(new Date()) ? "font-bold text-brand" : "text-muted"}`}>{DAY[r.day]}</span>
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink px-2.5 py-1.5 text-[11px] whitespace-nowrap text-white group-hover:block">
                {r.date.slice(5)} · 정답 {r.correct} · 오답 {r.wrong}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 이번 달 학습 캘린더: 풀이/등록한 날 표시 */
export function StudyCalendar({ activity }: { activity: Map<string, { solved: number; added: number }> }) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(now.getFullYear(), now.getMonth(), i + 1))];
  const today = ymd(now);
  return (
    <div>
      <div className="mb-3 grid grid-cols-7 gap-1.5 text-center text-[11px] text-muted">
        {DAY.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const key = ymd(d);
          const a = activity.get(key);
          const n = (a?.solved ?? 0) + (a?.added ?? 0);
          const isToday = key === today;
          const tone = isToday
            ? "bg-brand text-white font-bold"
            : n >= 10
              ? "border-2 border-brand text-brand font-semibold"
              : n > 0
                ? "border-2 border-brand-line text-brand"
                : "border border-line text-muted";
          return (
            <span
              key={i}
              title={a ? `${key} · 풀이 ${a.solved} · 등록 ${a.added}` : key}
              className={`flex aspect-square items-center justify-center rounded-lg text-[11px] ${tone}`}
            >
              {d.getDate()}
            </span>
          );
        })}
      </div>
    </div>
  );
}
