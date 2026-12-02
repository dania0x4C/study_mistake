// 화면에서 쓰는 조회 함수 모음 (서버 전용)
import "server-only";
import { allAttempts, attemptsFor, type Attempt } from "./db";
import type { Filters } from "./filters";
import { loadAllWithErrors, getProblem } from "./problems";
import type { Problem } from "./schema";
import { computeStatus, groupAttempts, type ProblemStatus } from "./srs";

export type ProblemWithStatus = { problem: Problem; status: ProblemStatus; attempts: Attempt[] };

export function loadAll() {
  const { problems, errors } = loadAllWithErrors();
  const byProblem = groupAttempts(allAttempts());
  const now = new Date();
  const items: ProblemWithStatus[] = problems.map((p) => {
    const attempts = byProblem.get(p.id) ?? [];
    return { problem: p, attempts, status: computeStatus(p, attempts, now) };
  });
  return { items, errors };
}

export function getProblemWithStatus(id: string): ProblemWithStatus | null {
  const problem = getProblem(id);
  if (!problem) return null;
  const attempts = attemptsFor(id);
  return { problem, attempts, status: computeStatus(problem, attempts) };
}

export function applyFilters(items: ProblemWithStatus[], f: Filters): ProblemWithStatus[] {
  const q = f.q.trim().toLowerCase();
  const out = items.filter(({ problem: p, status: s }) => {
    if (f.cats.length && !f.cats.includes(p.category)) return false;
    if (f.kinds.length && !f.kinds.includes(p.kind)) return false;
    if (!f.includeAi && p.aiGenerated) return false;
    if (f.status === "due" && !s.isDue) return false;
    if (q) {
      const hay = [p.id, p.question, p.explanation, p.source ?? "", ...p.tags, ...(p.choices ?? [])].join("\n").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return sortItems(out, f.sort);
}

export function sortItems(items: ProblemWithStatus[], sort: Filters["sort"]) {
  const arr = [...items];
  switch (sort) {
    case "wrongRate":
      // 재풀이 안 한 문제(null)는 오답률 1로 취급해 위로
      return arr.sort((a, b) => (b.status.wrongRate ?? 1) - (a.status.wrongRate ?? 1) || b.status.wrong - a.status.wrong);
    case "due":
      return arr.sort((a, b) => a.status.due.getTime() - b.status.due.getTime());
    case "id":
      return arr.sort((a, b) => a.problem.id.localeCompare(b.problem.id));
    default:
      return arr.sort((a, b) => b.problem.createdAt.localeCompare(a.problem.createdAt) || b.problem.id.localeCompare(a.problem.id));
  }
}
