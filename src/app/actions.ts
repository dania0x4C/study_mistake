"use server";

import { revalidatePath } from "next/cache";
import { CATEGORY_IDS, type ConfidenceId, type ReasonId } from "@/lib/constants";
import { encodeAnswer } from "@/lib/answers";
import { deleteAttemptsFor, insertAttempt, renameAttempts } from "@/lib/db";
import { deleteProblemFile, getProblem, nextId, saveProblem } from "@/lib/problems";
import { deleteInboxItem } from "@/lib/inbox";
import { addReason } from "@/lib/reasons";
import type { Answer, Frontmatter, Problem } from "@/lib/schema";
import { ymd } from "@/lib/srs";

export type ProblemInput = Omit<Frontmatter, "id" | "createdAt"> & {
  id?: string;
  createdAt?: string;
  question: string;
  explanation: string;
};

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveProblemAction(input: ProblemInput): Promise<ActionResult> {
  try {
    if (!(CATEGORY_IDS as readonly string[]).includes(input.category)) throw new Error("과목을 선택하세요");
    if (!input.question.trim()) throw new Error("문제 본문을 입력하세요");
    let id = input.id;
    // 새 문제이거나 과목을 바꿨으면 새 id 발급
    const existing = id ? getProblem(id) : null;
    if (!existing || existing.category !== input.category) id = nextId(input.category);
    const problem: Problem = {
      ...input,
      id: id!,
      createdAt: existing?.createdAt ?? input.createdAt ?? ymd(new Date()),
    };
    saveProblem(problem);
    if (existing && existing.id !== problem.id) {
      deleteProblemFile(existing.id);
      renameAttempts(existing.id, problem.id);
    }
    revalidatePath("/", "layout");
    return { ok: true, id: problem.id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function deleteProblemAction(id: string): Promise<ActionResult> {
  deleteProblemFile(id);
  deleteAttemptsFor(id);
  revalidatePath("/", "layout");
  return { ok: true, id };
}

export type AttemptInput = {
  problemId: string;
  myAnswer: Answer | undefined;
  correct: boolean;
  timeSec: number | null;
  confidence: ConfidenceId | null;
  reason: ReasonId | null;
  memo: string | null;
  confused: number[];
};

export async function recordAttemptAction(a: AttemptInput) {
  insertAttempt({
    problemId: a.problemId,
    answeredAt: new Date().toISOString(),
    myAnswer: encodeAnswer(a.myAnswer),
    correct: a.correct,
    timeSec: a.timeSec,
    confidence: a.confidence,
    reason: a.reason,
    memo: a.memo?.trim() || null,
    confused: [...new Set(a.confused)].sort((x, y) => x - y),
  });
  // revalidate 하지 않는다: 퀴즈 화면이 다시 렌더되면 무작위 출제가 다시 섞여 진행 상태가 초기화됨.
  // 모든 페이지가 force-dynamic이라 다른 화면으로 이동하면 새 데이터를 읽는다.
  return { ok: true };
}

// ── 오답 이유 관리 ──
export async function addReasonAction(label: string) {
  try {
    const reason = addReason(label);
    // 퀴즈/등록 화면 도중에 호출되므로 revalidate 하지 않는다 (ReasonPicker가 목록을 직접 갱신)
    return { ok: true as const, reason };
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
}

// ── 빠른 등록 대기열 ──
export async function deleteInboxItemAction(id: string) {
  deleteInboxItem(id);
  revalidatePath("/", "layout");
  return { ok: true as const };
}
