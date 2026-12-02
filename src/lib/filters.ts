// URL 쿼리 <-> 필터 상태 (클라이언트/서버 공용)
import { CATEGORY_IDS, KIND_IDS } from "./constants";

export const STATUS_OPTIONS = [
  { id: "all", label: "전체" },
  { id: "due", label: "오늘 복습" },
] as const;
export type StatusFilter = (typeof STATUS_OPTIONS)[number]["id"];

export const SORT_OPTIONS = [
  { id: "recent", label: "최근 등록순" },
  { id: "wrongRate", label: "오답률 높은 순" },
  { id: "due", label: "복습일 빠른 순" },
  { id: "id", label: "번호순" },
] as const;
export type SortId = (typeof SORT_OPTIONS)[number]["id"];

export type Filters = {
  cats: string[];
  kinds: string[];
  status: StatusFilter;
  sort: SortId;
  q: string;
  includeAi: boolean;
};

type SP = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}
function list(v: string | string[] | undefined, allowed: readonly string[]) {
  const s = one(v);
  return s ? s.split(",").filter((x) => allowed.includes(x)) : [];
}

export function parseFilters(sp: SP): Filters {
  const status = one(sp.status);
  const sort = one(sp.sort);
  return {
    cats: list(sp.cat, CATEGORY_IDS),
    kinds: list(sp.kind, KIND_IDS),
    status: STATUS_OPTIONS.some((o) => o.id === status) ? (status as StatusFilter) : "all",
    sort: SORT_OPTIONS.some((o) => o.id === sort) ? (sort as SortId) : "recent",
    q: one(sp.q) ?? "",
    includeAi: one(sp.ai) !== "0",
  };
}

export function filtersToQuery(f: Partial<Filters>) {
  const p = new URLSearchParams();
  if (f.cats?.length) p.set("cat", f.cats.join(","));
  if (f.kinds?.length) p.set("kind", f.kinds.join(","));
  if (f.status && f.status !== "all") p.set("status", f.status);
  if (f.sort && f.sort !== "recent") p.set("sort", f.sort);
  if (f.q) p.set("q", f.q);
  if (f.includeAi === false) p.set("ai", "0");
  return p.toString();
}
