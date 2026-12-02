import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

// 표(GFM) · 코드 하이라이트 · 수식($...$, $$...$$) · 이미지
// remark-cjk-friendly: "**굵게(영문)**한글" 처럼 기호 뒤에 한글이 붙어도 굵게가 적용되도록
const remarkPlugins = [remarkGfm, remarkCjkFriendly, remarkMath];
const rehypePlugins = [rehypeKatex, rehypeHighlight];

export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose-note text-[15px] text-ink ${className}`}>
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** 선지처럼 한 줄짜리 내용: 문단 여백 없이 수식·코드·이미지만 렌더 */
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <span className="prose-inline">
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={{ p: ({ children }) => <>{children}</> }}>
        {children}
      </ReactMarkdown>
    </span>
  );
}
