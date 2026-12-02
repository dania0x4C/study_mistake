// 빠른 등록: inbox/<YYYYMMDD-HHMMSS>/ 에 memo.md + 이미지들을 저장 → Claude Code가 "inbox 처리해"로 정리
import fs from "node:fs";
import path from "node:path";

export const INBOX_DIR = path.join(process.cwd(), "inbox");
const ITEM_RE = /^\d{8}-\d{6}(-\d+)?$/;
export const IMAGE_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

export type InboxItem = { id: string; memo: string; images: string[]; createdAt: Date };

function stamp(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function isInboxItemId(id: string) {
  return ITEM_RE.test(id);
}

/** 처리 대기 중인 항목 (inbox/done 제외). 폴더 형식이 아닌 파일(직접 넣은 스크린샷)도 하나씩 항목으로 보여준다 */
export function listInbox(): InboxItem[] {
  if (!fs.existsSync(INBOX_DIR)) return [];
  const out: InboxItem[] = [];
  for (const name of fs.readdirSync(INBOX_DIR)) {
    if (name === "done" || name.startsWith(".")) continue;
    const full = path.join(INBOX_DIR, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      const files = fs.readdirSync(full);
      const memoFile = path.join(full, "memo.md");
      out.push({
        id: name,
        memo: fs.existsSync(memoFile) ? fs.readFileSync(memoFile, "utf8").trim() : "",
        images: files.filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f)).sort(),
        createdAt: st.mtime,
      });
    } else {
      out.push({ id: name, memo: "", images: /\.(png|jpe?g|gif|webp)$/i.test(name) ? [name] : [], createdAt: st.mtime });
    }
  }
  return out.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function createInboxItem(memo: string, images: { type: string; data: Buffer }[]) {
  if (!memo.trim() && images.length === 0) throw new Error("이미지나 메모를 넣어 주세요");
  const base = stamp(new Date());
  let id = base;
  for (let n = 2; fs.existsSync(path.join(INBOX_DIR, id)); n++) id = `${base}-${n}`;
  const dir = path.join(INBOX_DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "memo.md"), memo.trim() + "\n");
  images.forEach((img, i) => {
    const ext = IMAGE_EXT[img.type];
    if (!ext) throw new Error("png/jpg/gif/webp 이미지만 가능합니다");
    fs.writeFileSync(path.join(dir, `${i + 1}${ext}`), img.data);
  });
  return id;
}

/** 사용자가 앱에서 취소한 항목만 지운다 (inbox 폴더 형식 항목만) */
export function deleteInboxItem(id: string) {
  if (!isInboxItemId(id)) throw new Error("잘못된 항목");
  fs.rmSync(path.join(INBOX_DIR, id), { recursive: true, force: true });
}
