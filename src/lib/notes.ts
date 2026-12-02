// Claude가 쌓는 출제 패턴 (data/patterns/*.md)
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { DATA_DIR } from "./problems";

export const PATTERNS_DIR = path.join(DATA_DIR, "patterns");

export type Pattern = { id: string; title: string; category: string; tags: string[]; updatedAt: string; body: string };

const str = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? "" : String(v));

function readMd(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => ({ file, ...matter(fs.readFileSync(path.join(dir, file), "utf8")) }));
}

export function loadPatterns(): Pattern[] {
  return readMd(PATTERNS_DIR).map(({ file, data, content }) => ({
    id: file.replace(/\.md$/, ""),
    title: str(data.title) || file,
    category: str(data.category),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    updatedAt: str(data.updatedAt),
    body: content.trim(),
  }));
}

export function getPattern(id: string) {
  return loadPatterns().find((p) => p.id === id) ?? null;
}
