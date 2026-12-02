import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";
import { DATA_DIR } from "./problems";
import type { ConfidenceId, ReasonId } from "./constants";

export type Attempt = {
  id: number;
  problemId: string;
  answeredAt: string; // ISO
  myAnswer: string; // JSON 인코딩된 답
  correct: boolean;
  timeSec: number | null;
  confidence: ConfidenceId | null;
  reason: ReasonId | null;
  memo: string | null;
  /** 고른 답과 별개로 헷갈렸던 선지 번호들 */
  confused: number[];
};

type Row = {
  id: number;
  problem_id: string;
  answered_at: string;
  my_answer: string;
  correct: number;
  time_sec: number | null;
  confidence: string | null;
  reason: string | null;
  memo: string | null;
  confused: string | null;
};

const globalForDb = globalThis as unknown as { __gongDb?: Database.Database };

export function db() {
  if (!globalForDb.__gongDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const d = new Database(path.join(DATA_DIR, "study.db"));
    d.exec(`
      CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        problem_id TEXT NOT NULL,
        answered_at TEXT NOT NULL,
        my_answer TEXT NOT NULL,
        correct INTEGER NOT NULL,
        time_sec REAL,
        confidence TEXT,
        reason TEXT,
        memo TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_attempts_problem ON attempts(problem_id, answered_at);
    `);
    // 마이그레이션: 컬럼 추가
    const cols = (d.prepare("PRAGMA table_info(attempts)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("confused")) d.exec("ALTER TABLE attempts ADD COLUMN confused TEXT");
    globalForDb.__gongDb = d;
  }
  return globalForDb.__gongDb;
}

function toAttempt(r: Row): Attempt {
  return {
    id: r.id,
    problemId: r.problem_id,
    answeredAt: r.answered_at,
    myAnswer: r.my_answer,
    correct: !!r.correct,
    timeSec: r.time_sec,
    confidence: r.confidence as ConfidenceId | null,
    reason: r.reason as ReasonId | null,
    memo: r.memo,
    confused: r.confused ? (JSON.parse(r.confused) as number[]) : [],
  };
}

export function allAttempts(): Attempt[] {
  return (db().prepare("SELECT * FROM attempts ORDER BY answered_at").all() as Row[]).map(toAttempt);
}

export function attemptsFor(problemId: string): Attempt[] {
  return (
    db().prepare("SELECT * FROM attempts WHERE problem_id = ? ORDER BY answered_at").all(problemId) as Row[]
  ).map(toAttempt);
}

export function insertAttempt(a: Omit<Attempt, "id">) {
  db()
    .prepare(
      `INSERT INTO attempts (problem_id, answered_at, my_answer, correct, time_sec, confidence, reason, memo, confused)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      a.problemId,
      a.answeredAt,
      a.myAnswer,
      a.correct ? 1 : 0,
      a.timeSec,
      a.confidence,
      a.reason,
      a.memo,
      a.confused.length ? JSON.stringify(a.confused) : null,
    );
}

export function renameAttempts(oldId: string, newId: string) {
  db().prepare("UPDATE attempts SET problem_id = ? WHERE problem_id = ?").run(newId, oldId);
}

export function deleteAttemptsFor(problemId: string) {
  db().prepare("DELETE FROM attempts WHERE problem_id = ?").run(problemId);
}
