import { CopyIcon } from "lucide-react";

import { Button } from "@/components/shadcn/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/shadcn/tooltip";
import { notify } from "@/lib/notify.ts";
import { cn } from "@/lib/utils.ts";

type CopyButtonProps = {
  value: string;
  label: string;
  className?: string;
};

export function CopyButton({ value, label, className }: CopyButtonProps) {
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(value);
      notify.success(`${label} copied`);
    } catch {
      notify.error(`Failed to copy ${label.toLowerCase()}`);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Copy ${label.toLowerCase()}`}
            className={cn("shrink-0", className)}
            onClick={copyToClipboard}
          />
        }
      >
        <CopyIcon />
      </TooltipTrigger>
      <TooltipContent>Copy {label.toLowerCase()}</TooltipContent>
    </Tooltip>
  );
}
