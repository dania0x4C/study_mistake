"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteInboxItemAction } from "@/app/actions";
import { Badge, Card, CardTitle } from "./ui";

type Item = { id: string; memo: string; images: string[]; folder: boolean };

export function InboxList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (items.length === 0) return null;
  return (
    <Card>
      <CardTitle right={<Badge tone="wrong">{items.length}개</Badge>}>등록 대기</CardTitle>
      <p className="-mt-2 mb-4 text-xs text-muted">
        Claude Code에게 <b className="text-ink">&quot;inbox 처리해&quot;</b>라고 하면 분류·정답·해설·출제 패턴까지 정리해서 등록합니다.
      </p>
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.id} className="flex gap-3 rounded-2xl border border-line p-3">
            <div className="flex shrink-0 gap-1.5">
              {it.images.slice(0, 3).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={f}
                  src={`/api/inbox/${encodeURIComponent(it.folder ? it.id : f)}/${encodeURIComponent(f)}`}
                  alt=""
                  className="h-16 w-16 rounded-lg border border-line object-cover"
                />
              ))}
              {it.images.length > 3 && <span className="self-center text-xs text-muted">+{it.images.length - 3}</span>}
            </div>
            <p className="min-w-0 flex-1 text-xs whitespace-pre-line text-ink">{it.memo || <span className="text-muted">(메모 없음)</span>}</p>
            {it.folder && (
              <button
                type="button"
                disabled={pending}
                title="이 항목 취소"
                onClick={() => {
                  if (!confirm("이 등록 대기 항목을 지울까요?")) return;
                  start(async () => {
                    await deleteInboxItemAction(it.id);
                    router.refresh();
                  });
                }}
                className="self-start p-1 text-muted hover:text-red-500"
              >
                <Trash2 size={15} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
