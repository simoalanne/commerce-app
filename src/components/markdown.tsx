import { cn } from "cn";
import { Streamdown } from "streamdown";

/** Rendered markdown, styled by a typeset. Raw HTML in it is sanitized. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("typeset", className)}>
      <Streamdown mode="static" controls={false}>
        {children}
      </Streamdown>
    </div>
  );
}
