import fs from "node:fs";
import path from "node:path";
import { INBOX_DIR } from "@/lib/inbox";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" };

/** 등록 대기 이미지 미리보기 */
export async function GET(_req: Request, { params }: { params: Promise<{ item: string; file: string }> }) {
  const { item, file } = await params;
  const safeItem = path.basename(item);
  const safeFile = path.basename(file);
  const full = safeItem === safeFile ? path.join(INBOX_DIR, safeFile) : path.join(INBOX_DIR, safeItem, safeFile);
  const type = TYPES[path.extname(safeFile).toLowerCase()];
  if (!type || !fs.existsSync(full)) return new Response("Not found", { status: 404 });
  return new Response(fs.readFileSync(full), { headers: { "Content-Type": type, "Cache-Control": "no-cache" } });
}
