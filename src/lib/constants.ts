// 분류 체계의 단일 기준. 클라이언트/서버/CLI 모두 여기서 가져다 쓴다.

export const GROUPS = [
  { id: "ncs", label: "NCS" },
  { id: "major", label: "전공" },
] as const;
export type GroupId = (typeof GROUPS)[number]["id"];

export const CATEGORIES = [
  { id: "ncs-comm", label: "의사소통", group: "ncs" },
  { id: "ncs-math", label: "수리", group: "ncs" },
  { id: "ncs-prob", label: "문제해결", group: "ncs" },
  { id: "ncs-res", label: "자원관리", group: "ncs" },
  { id: "ncs-info", label: "정보", group: "ncs" },
  { id: "arch", label: "컴퓨터구조", group: "major" },
  { id: "os", label: "운영체제", group: "major" },
  { id: "db", label: "데이터베이스", group: "major" },
  { id: "net", label: "네트워크", group: "major" },
  { id: "sec", label: "보안", group: "major" },
  { id: "ds", label: "자료구조", group: "major" },
  { id: "algo", label: "알고리즘", group: "major" },
  { id: "se", label: "소프트웨어공학", group: "major" },
  { id: "bigdata", label: "빅데이터분석", group: "major" },
  { id: "trend", label: "최신기술", group: "major" },
] as const satisfies readonly { id: string; label: string; group: GroupId }[];
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];

export const KINDS = [
  { id: "general", label: "일반" },
  { id: "code", label: "코드" },
  { id: "calc", label: "계산" },
  { id: "data", label: "자료해석" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
export const KIND_IDS = KINDS.map((k) => k.id) as [KindId, ...KindId[]];

export const CONFIDENCES = [
  { id: "sure", label: "확실" },
  { id: "unsure", label: "애매" },
  { id: "guess", label: "찍음" },
] as const;
export type ConfidenceId = (typeof CONFIDENCES)[number]["id"];
export const CONFIDENCE_IDS = CONFIDENCES.map((c) => c.id) as [ConfidenceId, ...ConfidenceId[]];

/** 오답 이유 기본값. 실제 목록은 data/reasons.json (앱 설정 화면이나 Claude가 추가 가능) */
export const DEFAULT_REASONS: Reason[] = [
  { id: "concept", label: "개념 부족" },
  { id: "memory", label: "암기 부족" },
  { id: "trap", label: "함정/문제 오독" },
  { id: "calc", label: "계산 실수" },
  { id: "time", label: "시간 부족" },
  { id: "confused", label: "헷갈린 선지" },
];
export type Reason = { id: string; label: string; hidden?: boolean };
export type ReasonId = string;
export function reasonLabelOf(reasons: Reason[], id: string) {
  return reasons.find((r) => r.id === id)?.label ?? id;
}

/** NCS는 이 시간을 넘기면 답이 맞아도 오답으로 처리 */
export const NCS_TIME_LIMIT_SEC = 180;
export const TIME_OVER_REASON = "time";

/** NCS 풀이 시간 구간. max는 포함(이하), 마지막은 3분 초과. */
export const TIME_BUCKETS = [
  { id: "30s", label: "30초", max: 30 },
  { id: "1m", label: "1분", max: 60 },
  { id: "1m30s", label: "1분 30초", max: 90 },
  { id: "2m", label: "2분", max: 120 },
  { id: "2m30s", label: "2분 30초", max: 150 },
  { id: "3m", label: "3분", max: 180 },
  { id: "over", label: "3분 초과", max: Infinity },
] as const;
export type TimeBucket = (typeof TIME_BUCKETS)[number];


export function categoryLabel(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
export function categoryGroup(id: string): GroupId | undefined {
  return CATEGORIES.find((c) => c.id === id)?.group;
}
export function isNcs(categoryId: string) {
  return categoryGroup(categoryId) === "ncs";
}
export function kindLabel(id: string) {
  return KINDS.find((k) => k.id === id)?.label ?? id;
}
export function confidenceLabel(id: string) {
  return CONFIDENCES.find((c) => c.id === id)?.label ?? id;
}
export function timeBucket(sec: number): TimeBucket {
  return TIME_BUCKETS.find((b) => sec <= b.max) ?? TIME_BUCKETS[TIME_BUCKETS.length - 1];
}
export function formatSec(sec: number) {
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  if (m === 0) return `${s}초`;
  return s % 60 === 0 ? `${m}분` : `${m}분 ${String(s % 60).padStart(2, "0")}초`;
}
