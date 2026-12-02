// 통계 집계 (순수 함수: 앱과 CLI가 같이 사용)
import { CATEGORIES, TIME_BUCKETS, isNcs, timeBucket, type Reason } from "./constants";
import type { Attempt } from "./db";
import type { Problem } from "./schema";
import { GRADUATE_BOX, addDays, startOfDay, ymd, type ProblemStatus } from "./srs";

type Item = { problem: Problem; status: ProblemStatus; attempts: Attempt[] };

export function categoryStats(items: Item[]) {
  return CATEGORIES.map((c) => {
    const its = items.filter((i) => i.problem.category === c.id);
    const reviews = its.reduce((s, i) => s + i.status.reviews, 0);
    const wrong = its.reduce((s, i) => s + i.status.wrong, 0);
    return {
      id: c.id,
      label: c.label,
      group: c.group,
      total: its.length,
      due: its.filter((i) => i.status.isDue).length,
      graduated: its.filter((i) => i.status.graduated).length,
      reviews,
      wrong,
      wrongRate: reviews ? wrong / reviews : null,
      /** 평균 상자 / 졸업 상자 → 0~1 */
      mastery: its.length ? its.reduce((s, i) => s + i.status.box, 0) / its.length / GRADUATE_BOX : 0,
    };
  });
}

/** 오답 이유별 횟수. 숨긴 이유는 기록이 있을 때만, 목록에 없는 id도 그대로 보여준다 */
export function reasonStats(items: Item[], reasons: Reason[]) {
  const counts = new Map<string, { initial: number; review: number }>();
  const get = (id: string) => counts.get(id) ?? (counts.set(id, { initial: 0, review: 0 }), counts.get(id)!);
  for (const { problem, attempts } of items) {
    const r = problem.initial?.reason;
    if (r) get(r).initial++;
    for (const a of attempts) if (a.reason) get(a.reason).review++;
  }
  const known = reasons.filter((r) => !r.hidden || counts.has(r.id)).map((r) => ({ id: r.id, label: r.label }));
  const unknown = [...counts.keys()].filter((id) => !reasons.some((r) => r.id === id)).map((id) => ({ id, label: id }));
  return [...known, ...unknown].map((r) => {
    const c = counts.get(r.id) ?? { initial: 0, review: 0 };
    return { ...r, ...c, total: c.initial + c.review };
  });
}

/** 헷갈린 선지 통계: 문제별로 자주 헷갈리거나 잘못 고른 선지 */
export function confusionStats(items: Item[]) {
  return items
    .map(({ problem, attempts }) => {
      const tally = new Map<number, number>();
      const add = (n: number) => tally.set(n, (tally.get(n) ?? 0) + 1);
      problem.initial?.confusedWith?.forEach(add);
      attempts.forEach((a) => a.confused.forEach(add));
      return { id: problem.id, tally: [...tally.entries()].sort((a, b) => b[1] - a[1]) };
    })
    .filter((x) => x.tally.length);
}

/** NCS 풀이 시간 구간별 기록 수(처음 오답 + 재풀이)와 재풀이 정답률 */
export function ncsTimeStats(items: Item[]) {
  const rows = TIME_BUCKETS.map((b) => ({ id: b.id, label: b.label, total: 0, initialWrong: 0, reviews: 0, correct: 0 }));
  const add = (sec: number, correct: boolean, initial: boolean) => {
    const row = rows.find((r) => r.id === timeBucket(sec).id)!;
    row.total++;
    if (initial) row.initialWrong++;
    else {
      row.reviews++;
      if (correct) row.correct++;
    }
  };
  for (const { problem, attempts } of items) {
    if (!isNcs(problem.category)) continue;
    if (problem.initial?.timeSec != null) add(problem.initial.timeSec, false, true);
    for (const a of attempts) if (a.timeSec != null) add(a.timeSec, a.correct, false);
  }
  return rows;
}

/** 최근 n일 날짜별 풀이 수 */
export function dailyStats(items: Item[], days = 7, now = new Date()) {
  const start = startOfDay(addDays(now, -(days - 1)));
  const rows = Array.from({ length: days }, (_, i) => {
    const d = addDays(start, i);
    return { date: ymd(d), day: d.getDay(), correct: 0, wrong: 0 };
  });
  for (const { attempts } of items) {
    for (const a of attempts) {
      const row = rows.find((r) => r.date === ymd(new Date(a.answeredAt)));
      if (!row) continue;
      if (a.correct) row.correct++;
      else row.wrong++;
    }
  }
  return rows;
}

/** 날짜별 활동량 (풀이 + 등록) — 학습 캘린더용 */
export function activityByDate(items: Item[]) {
  const m = new Map<string, { solved: number; added: number }>();
  const get = (k: string) => m.get(k) ?? (m.set(k, { solved: 0, added: 0 }), m.get(k)!);
  for (const { problem, attempts } of items) {
    get(problem.createdAt.slice(0, 10)).added++;
    for (const a of attempts) get(ymd(new Date(a.answeredAt))).solved++;
  }
  return m;
}

export function overview(items: Item[]) {
  const reviews = items.reduce((s, i) => s + i.status.reviews, 0);
  const wrong = items.reduce((s, i) => s + i.status.wrong, 0);
  return {
    total: items.length,
    due: items.filter((i) => i.status.isDue).length,
    graduated: items.filter((i) => i.status.graduated).length,
    reviews,
    wrongRate: reviews ? wrong / reviews : null,
  };
}

/** 풀이 시간 구간 분포 — 많은 순 상위 n개 (같으면 빠른 구간 먼저) */
export function timeDistribution(times: number[], n = 5) {
  const rows = TIME_BUCKETS.map((b, order) => ({ id: b.id, label: b.label, count: 0, order }));
  for (const t of times) rows.find((r) => r.id === timeBucket(t).id)!.count++;
  return rows
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, n);
}
