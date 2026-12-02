import { z } from "zod";
import { CATEGORY_IDS, CONFIDENCE_IDS, KIND_IDS } from "./constants";

/** choice: 1부터 시작하는 번호(복수정답은 배열) / short: 문자열 */
export const answerSchema = z.union([
  z.number().int().positive(),
  z.array(z.number().int().positive()).min(1),
  z.string().min(1),
]);
export type Answer = z.infer<typeof answerSchema>;

export const initialSchema = z.object({
  myAnswer: answerSchema.optional(),
  timeSec: z.number().nonnegative().optional(),
  confidence: z.enum(CONFIDENCE_IDS).optional(),
  reason: z.string().min(1).optional(), // data/reasons.json의 id
  memo: z.string().optional(),
  confusedWith: z.array(z.number().int().positive()).optional(), // 헷갈렸던 선지 번호
});
export type Initial = z.infer<typeof initialSchema>;

// YAML이 날짜를 Date로 읽을 수 있어서 문자열로 맞춘다.
const dateString = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}/, "YYYY-MM-DD 형식이어야 합니다"),
);

export const frontmatterSchema = z
  .object({
    id: z.string().regex(/^[a-z-]+-\d{4}$/, "id는 <과목>-<4자리 번호> 형식이어야 합니다"),
    category: z.enum(CATEGORY_IDS),
    kind: z.enum(KIND_IDS).default("general"),
    format: z.enum(["choice", "short"]),
    choices: z.array(z.coerce.string()).optional(),
    answer: answerSchema,
    source: z.string().optional(),
    tags: z.array(z.coerce.string()).default([]),
    /** 원본 스크린샷 (data/images 안 파일명) — 옮겨 적다 놓친 게 있어도 원본으로 확인 */
    sourceImages: z.array(z.string()).optional(),
    /** 출제 패턴 id (data/patterns/<id>.md) — Claude가 분석해서 붙임 */
    pattern: z.string().regex(/^[a-z0-9-]+$/, "pattern은 영문 소문자·숫자·하이픈").optional(),
    aiGenerated: z.boolean().default(false),
    /** 변형 문제의 원본 문제 id (aiGenerated: true일 때) */
    variantOf: z.string().optional(),
    createdAt: dateString,
    initial: initialSchema.optional(),
  })
  .superRefine((p, ctx) => {
    if (p.format === "choice") {
      if (!p.choices || p.choices.length < 2) {
        ctx.addIssue({ code: "custom", path: ["choices"], message: "객관식은 선지가 2개 이상 필요합니다" });
        return;
      }
      const nums = typeof p.answer === "number" ? [p.answer] : Array.isArray(p.answer) ? p.answer : null;
      if (!nums) {
        ctx.addIssue({ code: "custom", path: ["answer"], message: "객관식 정답은 번호여야 합니다" });
      } else if (nums.some((n) => n > p.choices!.length)) {
        ctx.addIssue({ code: "custom", path: ["answer"], message: "정답 번호가 선지 개수를 넘습니다" });
      }
    } else if (typeof p.answer !== "string") {
      ctx.addIssue({ code: "custom", path: ["answer"], message: "단답형 정답은 문자열이어야 합니다" });
    }
    if (p.variantOf && !p.aiGenerated) {
      ctx.addIssue({ code: "custom", path: ["variantOf"], message: "variantOf는 aiGenerated: true인 문제에만 씁니다" });
    }
    if (!p.id.startsWith(`${p.category}-`)) {
      ctx.addIssue({ code: "custom", path: ["id"], message: `id는 '${p.category}-'로 시작해야 합니다` });
    }
  });
export type Frontmatter = z.infer<typeof frontmatterSchema>;

export type Problem = Frontmatter & {
  question: string;
  explanation: string;
};
