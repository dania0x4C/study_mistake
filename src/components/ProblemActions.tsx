"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteProblemAction } from "@/app/actions";
import { btn } from "./ui";

export function DeleteProblemButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={btn.danger}
      onClick={() => {
        if (!confirm(`${id} 문제와 풀이 기록을 모두 삭제할까요?`)) return;
        start(async () => {
          await deleteProblemAction(id);
          router.push("/problems");
        });
      }}
    >
      <Trash2 size={15} /> 삭제
    </button>
  );
}
