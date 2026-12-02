import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { categoryLabel, isNcs, kindLabel } from "@/lib/constants";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded-3xl bg-white p-6 shadow-[var(--shadow-card)] ${className}`} {...props} />;
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-ink">{children}</h2>
      {right}
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

const btnBase = "inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50";
export const btn = {
  primary: `${btnBase} bg-brand text-white shadow-[0_8px_18px_-8px_rgb(47_111_237/0.8)] hover:bg-brand-dark`,
  secondary: `${btnBase} border border-line bg-white text-ink hover:border-brand-line hover:text-brand`,
  ghost: `${btnBase} text-muted hover:text-brand`,
  danger: `${btnBase} border border-line bg-white text-red-600 hover:border-red-300`,
};

export function LinkButton({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof btn }) {
  return <Link className={`${btn[variant]} ${className}`} {...props} />;
}

export function Badge({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "muted" | "wrong" | "ok" }) {
  const tones = {
    brand: "bg-brand-soft text-brand",
    muted: "bg-slate-100 text-slate-500",
    wrong: "bg-wrong-soft text-[#b85a1f]",
    ok: "bg-ok-soft text-ok",
  };
  return <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function ProblemBadges({ category, kind, aiGenerated }: { category: string; kind: string; aiGenerated?: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Badge tone={isNcs(category) ? "ok" : "brand"}>
        {isNcs(category) ? "NCS" : "전공"} · {categoryLabel(category)}
      </Badge>
      {kind !== "general" && <Badge tone="muted">{kindLabel(kind)}</Badge>}
      {aiGenerated && <Badge tone="wrong">AI 생성</Badge>}
    </span>
  );
}

export function ProgressBar({ value, tone = "brand" }: { value: number; tone?: "brand" | "wrong" }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-soft">
      <div
        className={`h-full rounded-full ${tone === "brand" ? "bg-brand" : "bg-wrong"}`}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">{children}</div>;
}

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft";
export const labelCls = "mb-1.5 block text-sm font-semibold text-ink";

/** 선지 번호 (원문자 글리프가 작게 보여서 직접 그림) */
export function ChoiceNum({ n, tone = "muted" }: { n: number; tone?: "muted" | "brand" | "solid" | "wrong" }) {
  const tones = {
    muted: "border-slate-300 text-slate-500",
    brand: "border-brand text-brand",
    solid: "border-brand bg-brand text-white",
    wrong: "border-wrong bg-wrong-soft text-[#b85a1f]",
  };
  return (
    <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${tones[tone]}`}>
      {n}
    </span>
  );
}
