import { notFound } from "next/navigation";
import { ProblemForm } from "@/components/ProblemForm";
import { PageHeader } from "@/components/ui";
import { getProblem } from "@/lib/problems";
import { loadReasons } from "@/lib/reasons";

export default async function EditProblemPage({ params }: PageProps<"/problems/[id]/edit">) {
  const { id } = await params;
  const problem = getProblem(id);
  if (!problem) notFound();
  return (
    <>
      <PageHeader title="문제 수정" sub={id} />
      <ProblemForm problem={problem} reasons={loadReasons()} />
    </>
  );
}
