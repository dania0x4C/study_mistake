import type { Attempt } from "./db";
import type { Problem } from "./schema";

/** 상자별 다음 복습까지 일수. 상자 5 = 졸업 (가끔 확인) */
export const BOX_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];
export const GRADUATE_BOX = 5;

export type ProblemStatus = {
  reviews: number;
  wrong: number;
  /** 재풀이 기준 오답률 (재풀이 없으면 null) */
  wrongRate: number | null;
  box: number;
  graduated: boolean;
  due: Date;
  isDue: boolean;
  lastAt: string | null;
  lastCorrect: boolean | null;
  lastConfidence: string | null;
  /** 다음 복습까지 간격(일) */
  interval: number;
  /** 복습일이 지난 일수 (안 지났으면 0) */
  overdueDays: number;
};

/** 헷갈림 없이(확실) 맞혔을 때만 상자가 올라간다. NCS 3분 초과는 기록 시점에 이미 오답 처리됨 */
export function nextBox(box: number, a: Pick<Attempt, "correct" | "confidence" | "confused">) {
  if (!a.correct) return 0;
  if (a.confidence === "sure" && !a.confused?.length) return Math.min(box + 1, GRADUATE_BOX);
  return box;
}

/** 문자열 → 0~1 사이 고정 난수 (같은 입력이면 항상 같은 값) */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** 복습 간격 흔들기(±15%): 같은 날 등록·복습한 문제들이 같은 날 한꺼번에 몰리지 않게 */
export function fuzzedInterval(box: number, seed: string) {
  const base = BOX_INTERVAL_DAYS[box];
  if (base < 3) return base;
  const spread = Math.max(1, Math.round(base * 0.15));
  return base + Math.round((hash01(seed) * 2 - 1) * spread);
}

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** 로컬 시간 기준 YYYY-MM-DD */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function computeStatus(p: Problem, attempts: Attempt[], now = new Date()): ProblemStatus {
  let box = 0;
  for (const a of attempts) box = nextBox(box, a);
  const last = attempts.at(-1) ?? null;
  const wrong = attempts.filter((a) => !a.correct).length;
  const base = last ? startOfDay(new Date(last.answeredAt)) : startOfDay(new Date(p.createdAt));
  // 아직 한 번도 다시 안 푼 문제는 바로 복습 대상
  const interval = last ? fuzzedInterval(box, `${p.id}#${attempts.length}`) : 0;
  const due = addDays(base, interval);
  return {
    reviews: attempts.length,
    wrong,
    wrongRate: attempts.length ? wrong / attempts.length : null,
    box,
    graduated: box >= GRADUATE_BOX,
    due,
    isDue: due.getTime() <= startOfDay(now).getTime(),
    lastAt: last?.answeredAt ?? null,
    lastCorrect: last ? last.correct : null,
    lastConfidence: last?.confidence ?? null,
    interval,
    overdueDays: Math.max(0, Math.round((startOfDay(now).getTime() - due.getTime()) / 86400000)),
  };
}

export function groupAttempts(attempts: Attempt[]) {
  const m = new Map<string, Attempt[]>();
  for (const a of attempts) {
    const arr = m.get(a.problemId) ?? [];
    arr.push(a);
    m.set(a.problemId, arr);
  }
  return m;
}
