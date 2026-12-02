import type { Answer } from "./schema";

export function answerNumbers(a: Answer | undefined): number[] {
  if (typeof a === "number") return [a];
  if (Array.isArray(a)) return [...a].sort((x, y) => x - y);
  return [];
}

function normalizeText(s: string) {
  return s.replace(/\s+/g, "").toLowerCase();
}

/** 단답형은 공백·대소문자 무시 비교 (퀴즈에서는 자가채점으로 덮어쓸 수 있음) */
export function isCorrect(correct: Answer, given: Answer | undefined): boolean {
  if (given === undefined) return false;
  if (typeof correct === "string") return typeof given === "string" && normalizeText(correct) === normalizeText(given);
  const a = answerNumbers(correct);
  const b = answerNumbers(given);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];
export function circled(n: number) {
  return CIRCLED[n - 1] ?? `(${n})`;
}

export function formatAnswer(a: Answer | undefined): string {
  if (a === undefined) return "-";
  if (typeof a === "string") return a;
  return answerNumbers(a).join(", ") + "번";
}

export function encodeAnswer(a: Answer | undefined) {
  return JSON.stringify(a ?? null);
}

export function decodeAnswer(s: string): Answer | undefined {
  try {
    return (JSON.parse(s) ?? undefined) as Answer | undefined;
  } catch {
    return s;
  }
}
