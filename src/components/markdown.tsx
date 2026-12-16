import { cn } from "cn";
import ReactMarkdown from "react-markdown";

/** Markdown written in the admin, styled by a typeset. HTML in it is shown as text. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("typeset", className)}>
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
