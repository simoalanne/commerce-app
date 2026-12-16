import { XIcon } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";

/** A list of words, added by typing and pressing Enter. */
export function TagEditor({
  id,
  value,
  onChange,
  placeholder = "Type a tag and press Enter",
}: {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const addDraft = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();

    const tag = draft.trim();
    const isDuplicate = value.some((existing) => existing.toLowerCase() === tag.toLowerCase());
    if (tag && !isDuplicate) onChange([...value, tag]);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-2">
      <Input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={addDraft}
        placeholder={placeholder}
      />
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
              <Button
                variant="ghost"
                size="icon-xs"
                className="-mr-1.5"
                aria-label={`Remove ${tag}`}
                onClick={() => onChange(value.filter((existing) => existing !== tag))}
              >
                <XIcon />
              </Button>
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
