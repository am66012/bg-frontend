import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * Markdown for AI-written notes, styled with brand tokens. Raw HTML is not rendered (react-markdown's
 * default), so AI output can't inject markup.
 */
const components = {
  h1: (p) => <h3 className="mt-s-4 font-display text-h3 first:mt-0" {...p} />,
  h2: (p) => <h3 className="mt-s-4 font-display text-h3 first:mt-0" {...p} />,
  h3: (p) => <h4 className="mt-s-4 text-label uppercase tracking-[0.04em] text-spine-text first:mt-0" {...p} />,
  h4: (p) => <h5 className="mt-s-3 font-semibold first:mt-0" {...p} />,
  p: (p) => <p className="mt-s-2 first:mt-0" {...p} />,
  ul: (p) => <ul className="mt-s-2 flex list-disc flex-col gap-s-1 pl-s-5" {...p} />,
  ol: (p) => <ol className="mt-s-2 flex list-decimal flex-col gap-s-1 pl-s-5" {...p} />,
  strong: (p) => <strong className="font-semibold text-ink" {...p} />,
  a: ({ href, ...p }) => <a href={href} target="_blank" rel="noreferrer noopener" className="text-spine-text underline" {...p} />,
  blockquote: (p) => <blockquote className="mt-s-2 border-l-2 border-highlight pl-s-3 italic" {...p} />,
  code: ({ className, ...p }) => <code className={cn("rounded-sm bg-surface-sunken px-1 py-0.5 font-mono text-[0.9em]", className)} {...p} />,
  pre: (p) => <pre className="mt-s-2 overflow-x-auto rounded-sm bg-surface-sunken p-s-3 text-caption" {...p} />,
  table: (p) => (
    <div className="mt-s-2 overflow-x-auto">
      <table className="w-full border-collapse text-caption" {...p} />
    </div>
  ),
  th: (p) => <th className="border-b border-border-strong px-s-2 py-1 text-left font-semibold" {...p} />,
  td: (p) => <td className="border-b border-line px-s-2 py-1 align-top" {...p} />,
};

export function Markdown({ children, className }) {
  if (!children) return null;
  return (
    <div className={cn("break-words leading-7", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
