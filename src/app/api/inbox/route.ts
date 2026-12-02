import { revalidatePath } from "next/cache";
import { createInboxItem } from "@/lib/inbox";

/** 빠른 등록: form-data { memo, files[] } → inbox/<id>/ */
export async function POST(req: Request) {
  const form = await req.formData();
  const memo = String(form.get("memo") ?? "");
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  try {
    const images = await Promise.all(files.map(async (f) => ({ type: f.type, data: Buffer.from(await f.arrayBuffer()) })));
    const id = createInboxItem(memo, images);
    revalidatePath("/", "layout");
    return Response.json({ id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
