// Claude Code / 사용자용 CLI.  pnpm gong <명령>
//   validate              문제 파일 검증 (+ 오답 이유·패턴·변형 규칙 검사)
//   next-id <과목>        다음 문제 id 출력 (예: os → os-0004)
//   list [과목]           문제 목록 + 상태
//   stats                 과목별 오답률, 오답 이유, NCS 시간 구간, 헷갈린 선지 통계
//   unanalyzed            출제 패턴 분석이 안 된 실제 문제
//   patterns              출제 패턴 목록 (문제 수, 오답률)
//   profile <문제id>      한 문제의 오답 프로필 (고른 답, 헷갈린 선지, 이유, 시간) — 변형 문제 만들 때 사용
//   variant-candidates    변형 문제를 만들 후보 (docs/VARIANT_RULES.md 2장 조건)
//   categories            과목/유형/확신도/오답 이유 id 목록
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES, CATEGORY_IDS, CONFIDENCES, KINDS, categoryLabel, formatSec, isNcs, reasonLabelOf, timeBucket } from "../src/lib/constants";
import { answerNumbers, decodeAnswer, formatAnswer } from "../src/lib/answers";
import { allAttempts } from "../src/lib/db";
import { PATTERNS_DIR, loadPatterns } from "../src/lib/notes";
import { loadAllWithErrors, nextId } from "../src/lib/problems";
import { loadReasons } from "../src/lib/reasons";
import { computeStatus, groupAttempts, ymd } from "../src/lib/srs";
import { categoryStats, confusionStats, ncsTimeStats, overview, reasonStats } from "../src/lib/stats";

const pct = (x: number | null) => (x == null ? "-" : `${Math.round(x * 100)}%`);
const MAX_VARIANTS = 3;

function items() {
  const { problems, errors } = loadAllWithErrors();
  const by = groupAttempts(allAttempts());
  return {
    errors,
    items: problems.map((p) => {
      const attempts = by.get(p.id) ?? [];
      return { problem: p, attempts, status: computeStatus(p, attempts) };
    }),
  };
}

const [cmd, ...args] = process.argv.slice(2);

switch (cmd) {
  case "validate": {
    const { items: its, errors } = items();
    const reasons = loadReasons();
    const warnings: string[] = [];
    const ids = new Set(its.map((i) => i.problem.id));
    for (const { problem: p } of its) {
      if (p.initial?.reason && !reasons.some((r) => r.id === p.initial!.reason))
        warnings.push(`${p.id}: 오답 이유 '${p.initial.reason}'가 data/reasons.json에 없습니다`);
      if (p.pattern && !fs.existsSync(path.join(PATTERNS_DIR, `${p.pattern}.md`)))
        warnings.push(`${p.id}: 패턴 파일 data/patterns/${p.pattern}.md가 없습니다`);
      if (p.variantOf) {
        const orig = its.find((i) => i.problem.id === p.variantOf)?.problem;
        if (!ids.has(p.variantOf)) warnings.push(`${p.id}: 원본 ${p.variantOf}가 없습니다`);
        else if (orig?.aiGenerated) warnings.push(`${p.id}: 변형의 변형은 금지 (원본 ${p.variantOf}도 AI 생성)`);
      }
      if (p.aiGenerated && !p.variantOf) warnings.push(`${p.id}: AI 생성 문제인데 variantOf가 없습니다`);
    }
    const variantCount = new Map<string, number>();
    for (const { problem: p } of its) if (p.variantOf) variantCount.set(p.variantOf, (variantCount.get(p.variantOf) ?? 0) + 1);
    for (const [id, n] of variantCount) if (n > MAX_VARIANTS) warnings.push(`${id}: 변형이 ${n}개 (최대 ${MAX_VARIANTS})`);
    console.log(`문제 ${its.length}개 정상`);
    for (const e of errors) console.log(`✗ ${e.file}: ${e.message}`);
    for (const w of warnings) console.log(`⚠ ${w}`);
    if (errors.length) process.exit(1);
    break;
  }
  case "next-id": {
    const cat = args[0];
    if (!cat || !(CATEGORY_IDS as readonly string[]).includes(cat)) {
      console.error(`과목 id가 필요합니다: ${CATEGORY_IDS.join(", ")}`);
      process.exit(1);
    }
    console.log(nextId(cat));
    break;
  }
  case "list": {
    const { items: its } = items();
    for (const { problem: p, status: s } of its.filter((i) => !args[0] || i.problem.category === args[0])) {
      const first = p.question.split("\n").find((l) => l.trim())?.slice(0, 50) ?? "";
      console.log(
        `${p.id}\t${categoryLabel(p.category)}\t${p.aiGenerated ? "AI" : "실제"}\t${p.pattern ?? "(패턴없음)"}\t상자${s.box}\t오답률 ${pct(s.wrongRate)}(${s.reviews}회)\t복습 ${ymd(s.due)}${s.isDue ? "*" : ""}\t${first}`,
      );
    }
    break;
  }
  case "stats": {
    const { items: its } = items();
    const reasons = loadReasons();
    const o = overview(its);
    console.log(`# 전체: 문제 ${o.total}개, 오늘 복습 ${o.due}개, 졸업 ${o.graduated}개, 재풀이 ${o.reviews}회, 오답률 ${pct(o.wrongRate)}\n`);
    console.log("# 과목별 (문제수 / 재풀이 / 오답률 / 숙련도)");
    for (const c of categoryStats(its).filter((c) => c.total))
      console.log(`${c.label}\t${c.total}개\t${c.reviews}회\t${pct(c.wrongRate)}\t${pct(c.mastery)}`);
    console.log("\n# 오답 이유 (처음 / 재풀이)");
    for (const r of reasonStats(its, reasons)) console.log(`${r.label}\t${r.initial}\t${r.review}`);
    console.log("\n# NCS 시간 구간 (처음 오답 기록 / 재풀이 / 재풀이 정답률)");
    for (const b of ncsTimeStats(its)) console.log(`${b.label}\t${b.initialWrong}\t${b.reviews}\t${b.reviews ? pct(b.correct / b.reviews) : "-"}`);
    const conf = confusionStats(its);
    if (conf.length) {
      console.log("\n# 헷갈린 선지 (문제: 선지번호×횟수)");
      for (const c of conf) console.log(`${c.id}\t${c.tally.map(([n, k]) => `${n}번×${k}`).join(", ")}`);
    }
    break;
  }
  case "unanalyzed": {
    const { items: its } = items();
    const list = its.filter((i) => !i.problem.aiGenerated && !i.problem.pattern);
    if (!list.length) console.log("분석 대기 없음");
    for (const { problem: p } of list) console.log(`data/problems/${p.id}.md\t${categoryLabel(p.category)}\t${p.tags.join(",")}`);
    break;
  }
  case "patterns": {
    const { items: its } = items();
    for (const pt of loadPatterns()) {
      const ps = its.filter((i) => i.problem.pattern === pt.id);
      const reviews = ps.reduce((s, i) => s + i.status.reviews, 0);
      const wrong = ps.reduce((s, i) => s + i.status.wrong, 0);
      console.log(
        `${pt.id}\t${categoryLabel(pt.category)}\t${pt.title}\t실제 ${ps.filter((i) => !i.problem.aiGenerated).length} · 변형 ${ps.filter((i) => i.problem.aiGenerated).length}\t오답률 ${pct(reviews ? wrong / reviews : null)}`,
      );
    }
    break;
  }
  case "profile": {
    const { items: its } = items();
    const reasons = loadReasons();
    const it = its.find((i) => i.problem.id === args[0]);
    if (!it) {
      console.error("문제 id를 확인하세요");
      process.exit(1);
    }
    const { problem: p, attempts, status: s } = it;
    const choice = (n: number) => `${n}번(${p.choices?.[n - 1] ?? "?"})`;
    console.log(`# ${p.id} ${categoryLabel(p.category)} · 패턴 ${p.pattern ?? "없음"} · 정답 ${formatAnswer(p.answer)}`);
    console.log(`상자 ${s.box} · 재풀이 ${s.reviews}회 · 오답률 ${pct(s.wrongRate)} · 변형 ${its.filter((i) => i.problem.variantOf === p.id).length}개`);
    const row = (label: string, ans: string, ok: boolean | null, sec: number | null | undefined, conf: string | null | undefined, confused: number[] | undefined, reason: string | null | undefined, memo: string | null | undefined) =>
      console.log(
        [
          label,
          ok == null ? "오답" : ok ? "정답" : "오답",
          `고른답 ${ans}`,
          sec != null ? `${formatSec(sec)}${isNcs(p.category) ? `[${timeBucket(sec).label}]` : ""}` : "",
          conf ? CONFIDENCES.find((c) => c.id === conf)?.label : "",
          confused?.length ? `헷갈림 ${confused.map(choice).join(", ")}` : "",
          reason ? `이유 ${reasonLabelOf(reasons, reason)}` : "",
          memo ? `메모 "${memo}"` : "",
        ]
          .filter(Boolean)
          .join(" | "),
      );
    if (p.initial) {
      const mine = p.format === "choice" ? answerNumbers(p.initial.myAnswer).map(choice).join(", ") : formatAnswer(p.initial.myAnswer);
      row("처음", mine || "-", null, p.initial.timeSec, p.initial.confidence, p.initial.confusedWith, p.initial.reason, p.initial.memo);
    }
    for (const a of attempts) {
      const ans = decodeAnswer(a.myAnswer);
      const mine = p.format === "choice" ? answerNumbers(ans).map(choice).join(", ") : formatAnswer(ans);
      row(ymd(new Date(a.answeredAt)), mine || "-", a.correct, a.timeSec, a.confidence, a.confused, a.reason, a.memo);
    }
    break;
  }
  case "variant-candidates": {
    const { items: its } = items();
    const list = its.filter(({ problem: p, status: s, attempts }) => {
      if (p.aiGenerated || s.graduated) return false;
      if (its.filter((i) => i.problem.variantOf === p.id).length >= MAX_VARIANTS) return false;
      const last = attempts.at(-1);
      return (s.wrongRate ?? 1) >= 0.5 || s.box <= 1 || last?.confidence === "guess" || (last?.confused.length ?? 0) > 0;
    });
    if (!list.length) console.log("후보 없음");
    for (const { problem: p, status: s } of list)
      console.log(`${p.id}\t${p.pattern ?? "(먼저 패턴 분석)"}\t오답률 ${pct(s.wrongRate)}\t상자 ${s.box}\t변형 ${its.filter((i) => i.problem.variantOf === p.id).length}/${MAX_VARIANTS}`);
    break;
  }
  case "categories": {
    console.log("과목:", CATEGORIES.map((c) => `${c.id}=${c.label}`).join(", "));
    console.log("유형:", KINDS.map((k) => `${k.id}=${k.label}`).join(", "));
    console.log("확신도:", CONFIDENCES.map((k) => `${k.id}=${k.label}`).join(", "));
    console.log("오답 이유:", loadReasons().map((k) => `${k.id}=${k.label}${k.hidden ? "(숨김)" : ""}`).join(", "));
    break;
  }
  default:
    console.log(
      "사용법: pnpm gong <validate | next-id <과목> | list [과목] | stats | unanalyzed | patterns | profile <id> | variant-candidates | categories>",
    );
}
