import fs from "node:fs";
import path from "node:path";
import { DEFAULT_REASONS, type Reason } from "./constants";
import { DATA_DIR } from "./problems";

export const REASONS_FILE = path.join(DATA_DIR, "reasons.json");

export function loadReasons(): Reason[] {
  if (!fs.existsSync(REASONS_FILE)) {
    saveReasons(DEFAULT_REASONS);
    return [...DEFAULT_REASONS];
  }
  const raw = JSON.parse(fs.readFileSync(REASONS_FILE, "utf8")) as Reason[];
  return raw.filter((r) => r && typeof r.id === "string" && typeof r.label === "string");
}

function saveReasons(list: Reason[]) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(REASONS_FILE, JSON.stringify(list, null, 2) + "\n");
}

export function addReason(label: string): Reason {
  const name = label.trim();
  if (!name) throw new Error("이름을 입력하세요");
  const list = loadReasons();
  const same = list.find((r) => r.label === name);
  if (same) {
    if (same.hidden) saveReasons(list.map((r) => (r.id === same.id ? { id: r.id, label: r.label } : r)));
    return { id: same.id, label: same.label };
  }
  let n = 1;
  while (list.some((r) => r.id === `custom-${n}`)) n++;
  const reason = { id: `custom-${n}`, label: name };
  saveReasons([...list, reason]);
  return reason;
}
