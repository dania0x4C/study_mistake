/** Markdown 첫 줄을 미리보기용 평문으로 */
export function previewText(md: string, len = 90) {
  const line =
    md
      .replace(/```[\s\S]*?```/g, " [코드] ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " [이미지] ")
      .split("\n")
      .map((l) => l.replace(/^[#>\-*\s|]+/, "").replace(/[*_`|]/g, "").trim())
      .find(Boolean) ?? "";
  return line.length > len ? line.slice(0, len) + "…" : line;
}
