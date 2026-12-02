import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { frontmatterSchema, type Problem } from "./schema";

export const DATA_DIR = path.join(process.cwd(), "data");
export const PROBLEMS_DIR = path.join(DATA_DIR, "problems");
export const IMAGES_DIR = path.join(DATA_DIR, "images");

export type LoadError = { file: string; message: string };

/** 본문에서 `## 문제` / `## 해설` 섹션을 나눈다. */
export function splitBody(body: string) {
  const qMatch = body.match(/^##\s*문제\s*$/m);
  const eMatch = body.match(/^##\s*해설\s*$/m);
  if (!qMatch) return { question: body.trim(), explanation: "", ok: false };
  const qStart = qMatch.index! + qMatch[0].length;
  if (!eMatch || eMatch.index! < qStart) {
    return { question: body.slice(qStart).trim(), explanation: "", ok: !!eMatch };
  }
  return {
    question: body.slice(qStart, eMatch.index).trim(),
    explanation: body.slice(eMatch.index! + eMatch[0].length).trim(),
    ok: true,
  };
}

function parseFile(file: string): Problem {
  const raw = fs.readFileSync(path.join(PROBLEMS_DIR, file), "utf8");
  const { data, content } = matter(raw);
  const parsed = frontmatterSchema.safeParse(data);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new Error(msg);
  }
  const fm = parsed.data;
  if (`${fm.id}.md` !== file) throw new Error(`파일명(${file})과 id(${fm.id})가 다릅니다`);
  const { question, explanation, ok } = splitBody(content);
  if (!ok) throw new Error("본문에 '## 문제'와 '## 해설' 섹션이 모두 있어야 합니다");
  return { ...fm, question, explanation };
}

export function loadAllWithErrors(): { problems: Problem[]; errors: LoadError[] } {
  if (!fs.existsSync(PROBLEMS_DIR)) return { problems: [], errors: [] };
  const problems: Problem[] = [];
  const errors: LoadError[] = [];
  for (const file of fs.readdirSync(PROBLEMS_DIR).filter((f) => f.endsWith(".md")).sort()) {
    try {
      problems.push(parseFile(file));
    } catch (e) {
      errors.push({ file, message: (e as Error).message });
    }
  }
  return { problems, errors };
}

export function loadAllProblems(): Problem[] {
  return loadAllWithErrors().problems;
}

export function getProblem(id: string): Problem | null {
  if (!/^[a-z-]+-\d{4}$/.test(id)) return null;
  const file = `${id}.md`;
  if (!fs.existsSync(path.join(PROBLEMS_DIR, file))) return null;
  return parseFile(file);
}

export function nextId(category: string): string {
  const nums = fs.existsSync(PROBLEMS_DIR)
    ? fs
        .readdirSync(PROBLEMS_DIR)
        .map((f) => f.match(new RegExp(`^${category}-(\\d{4})\\.md$`)))
        .filter((m): m is RegExpMatchArray => !!m)
        .map((m) => Number(m[1]))
    : [];
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${category}-${String(n).padStart(4, "0")}`;
}

function stripUndefined<T>(v: T): T {
  if (Array.isArray(v)) return v.map(stripUndefined) as T;
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== undefined && x !== "")
        .map(([k, x]) => [k, stripUndefined(x)]),
    ) as T;
  }
  return v;
}

export function serializeProblem(p: Problem): string {
  const { question, explanation, ...fm } = p;
  // 필드 순서를 고정해서 diff가 읽기 쉽게
  const ordered: Record<string, unknown> = {
    id: fm.id,
    category: fm.category,
    kind: fm.kind,
    format: fm.format,
    choices: fm.format === "choice" ? fm.choices : undefined,
    answer: fm.answer,
    source: fm.source,
    tags: fm.tags,
    sourceImages: fm.sourceImages?.length ? fm.sourceImages : undefined,
    pattern: fm.pattern,
    // 실제 문제는 기본값(false)이라 생략, AI 변형 문제만 표시
    aiGenerated: fm.aiGenerated ? true : undefined,
    variantOf: fm.variantOf,
    createdAt: fm.createdAt,
    initial: fm.initial && Object.values(fm.initial).some((x) => x !== undefined && x !== "") ? fm.initial : undefined,
  };
  const clean = stripUndefined(ordered);
  frontmatterSchema.parse(clean);
  return matter.stringify(`\n## 문제\n\n${question.trim()}\n\n## 해설\n\n${explanation.trim()}\n`, clean);
}

export function saveProblem(p: Problem) {
  fs.mkdirSync(PROBLEMS_DIR, { recursive: true });
  fs.writeFileSync(path.join(PROBLEMS_DIR, `${p.id}.md`), serializeProblem(p));
}

export function deleteProblemFile(id: string) {
  const f = path.join(PROBLEMS_DIR, `${id}.md`);
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
