import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CopyButton } from "./copy-button";

type Node = { type: string; value?: string; children?: Node[] };
const textOf = (node?: Node): string => node?.value ?? node?.children?.map(textOf).join("") ?? "";

/** Rendu Markdown sans HTML brut : un contenu saisi en administration ne peut pas injecter de script. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-build">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) =>
            href?.startsWith("http") ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <a href={href}>{children}</a>,
          pre: ({ node, children }) => (
            <div className="relative">
              <pre tabIndex={0}>{children}</pre>
              <CopyButton text={textOf(node as unknown as Node).replace(/\n$/, "")} className="btn btn-ghost btn-sm absolute top-2 right-2 bg-raised!" />
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
