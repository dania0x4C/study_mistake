import fs from "node:fs";
import path from "node:path";
import { IMAGES_DIR } from "@/lib/problems";

const EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

/** 이미지 업로드: form-data { file, prefix } → { url } */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  const prefix = String(form.get("prefix") || "img").replace(/[^a-z0-9-]/gi, "") || "img";
  if (!(file instanceof File)) return Response.json({ error: "파일이 없습니다" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return Response.json({ error: "png/jpg/gif/webp만 가능합니다" }, { status: 400 });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  let n = 1;
  while (fs.existsSync(path.join(IMAGES_DIR, `${prefix}-${n}${ext}`))) n++;
  const name = `${prefix}-${n}${ext}`;
  fs.writeFileSync(path.join(IMAGES_DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/api/images/${name}` });
}
