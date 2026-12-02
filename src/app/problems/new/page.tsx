import { InboxList } from "@/components/InboxList";
import { ProblemForm } from "@/components/ProblemForm";
import { QuickCapture } from "@/components/QuickCapture";
import { RegisterTabs } from "@/components/RegisterTabs";
import { PageHeader } from "@/components/ui";
import { listInbox } from "@/lib/inbox";
import { loadReasons } from "@/lib/reasons";

export default function NewProblemPage() {
  const inbox = listInbox().map((it) => ({ id: it.id, memo: it.memo, images: it.images, folder: !it.images.includes(it.id) }));
  return (
    <>
      <PageHeader title="문제 등록" sub="스크린샷과 메모만 넣으면 Claude Code가 과목 분류·정답·해설·출제 패턴을 정리해서 등록합니다." />
      <RegisterTabs
        quick={
          <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
            <QuickCapture />
            <InboxList items={inbox} />
          </div>
        }
        manual={<ProblemForm reasons={loadReasons()} />}
      />
    </>
  );
}
