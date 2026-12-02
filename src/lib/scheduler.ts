// "오늘의 믹스" 출제기: 우선순위(복습일·약점) + 가중치 무작위 추출
//
// 1) 문제를 세 갈래로 나눈다
//    - 복습: 복습일이 된 문제
//    - 약점: 아직 복습일은 아니지만 오답률이 높거나, 헷갈리며 맞힌 문제
//    - 와일드카드: 나머지 전부 (졸업 문제 포함, 낮은 확률)
// 2) 비율(기본 60 / 25 / 15)대로 자리를 나누고, 모자란 자리는 다른 갈래가 채운다
// 3) 각 갈래 안에서는 가중치 무작위 추출(가중치가 클수록 뽑힐 확률이 높지만 확정은 아님)
//    → 오래 밀린 문제는 가중치가 계속 커져서 결국 나오고(굶지 않음),
//      매일 같은 순서로 같은 문제만 나오는 병목을 막는다
// 4) 같은 과목이 연달아 나오지 않게 섞는다
import type { ProblemWithStatus } from "./data";

export const MIX_RATIO = { due: 0.6, weak: 0.25, wild: 0.15 };

type Rng = () => number;

export function isWeak(i: ProblemWithStatus) {
  const s = i.status;
  if (s.graduated || s.isDue) return false;
  return (s.wrongRate ?? 1) >= 0.5 || (s.lastConfidence != null && s.lastConfidence !== "sure") || s.box <= 1;
}

/** 복습 갈래 가중치: 밀린 날수(로그) × 오답률 보정 */
export function dueWeight(i: ProblemWithStatus) {
  const s = i.status;
  let w = 1 + Math.log2(1 + s.overdueDays);
  w *= 1 + (s.wrongRate ?? 0.5);
  if (s.reviews === 0) w *= 1.5; // 등록만 하고 아직 다시 안 푼 문제
  return w;
}

export function weakWeight(i: ProblemWithStatus) {
  const s = i.status;
  let w = 1 + (s.wrongRate ?? 0.5);
  if (s.box <= 1) w *= 1.5;
  if (s.lastConfidence === "guess") w *= 1.3;
  return w;
}

export function wildWeight(i: ProblemWithStatus) {
  return i.status.graduated ? 0.4 : 1;
}

/** 가중치 비복원 추출 (Efraimidis–Spirakis) */
export function weightedSample<T>(items: T[], k: number, weight: (t: T) => number, rng: Rng = Math.random): T[] {
  return items
    .map((t) => ({ t, key: -Math.log(1 - rng()) / Math.max(1e-6, weight(t)) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, k)
    .map((x) => x.t);
}

/** 같은 과목이 연달아 나오지 않도록 무작위로 늘어놓기 */
export function interleave(items: ProblemWithStatus[], rng: Rng = Math.random) {
  const pool = [...items];
  const out: ProblemWithStatus[] = [];
  while (pool.length) {
    const last = out.at(-1)?.problem.category;
    const candidates = pool.filter((i) => i.problem.category !== last);
    const from = candidates.length ? candidates : pool;
    const pick = from[Math.floor(rng() * from.length)];
    out.push(pick);
    pool.splice(pool.indexOf(pick), 1);
  }
  return out;
}

export function buildMix(items: ProblemWithStatus[], n: number, rng: Rng = Math.random) {
  const due = items.filter((i) => i.status.isDue);
  const weak = items.filter(isWeak);
  const wild = items.filter((i) => !i.status.isDue && !isWeak(i));

  let dueN = Math.min(due.length, Math.round(n * MIX_RATIO.due));
  let weakN = Math.min(weak.length, Math.round(n * MIX_RATIO.weak));
  let wildN = Math.min(wild.length, n - dueN - weakN);
  // 남는 자리는 복습 → 약점 → 와일드카드 순으로 채운다
  let left = n - dueN - weakN - wildN;
  const fill = (cur: number, cap: number) => {
    const add = Math.min(left, cap - cur);
    left -= add;
    return cur + add;
  };
  dueN = fill(dueN, due.length);
  weakN = fill(weakN, weak.length);
  wildN = fill(wildN, wild.length);

  const picked = [
    ...weightedSample(due, dueN, dueWeight, rng),
    ...weightedSample(weak, weakN, weakWeight, rng),
    ...weightedSample(wild, wildN, wildWeight, rng),
  ];
  return {
    list: interleave(picked, rng),
    breakdown: { due: dueN, weak: weakN, wild: wildN },
    backlog: due.length,
  };
}
