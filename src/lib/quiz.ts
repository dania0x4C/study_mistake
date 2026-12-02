export const QUIZ_MODES = [
  { id: "mix", label: "오늘의 믹스", desc: "복습 60% · 약점 25% · 와일드카드 15%를 가중치 무작위로" },
  { id: "filter", label: "목록 조건 그대로", desc: "문제 목록에서 건 필터·정렬 그대로" },
] as const;
export type QuizMode = (typeof QUIZ_MODES)[number]["id"];
