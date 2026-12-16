import type { InferClientResponse } from "@better-rest/core";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { PencilIcon, PlusIcon, TrashIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { AsyncBoundary } from "@/components/async-boundary.tsx";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/shadcn/command";
import { Input } from "@/components/shadcn/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/shadcn/popover";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { defaultNewTagColor, readableTextColor } from "./tag-colors.ts";
import { TagDeleteDialog } from "./tag-delete-dialog.tsx";

type Tag = InferClientResponse<typeof adminApi.tags.getAll.fetch>["body"][number];

type TagMultiSelectProps = {
  id?: string;
  value: number[];
  onChange: (value: number[]) => void;
};

/** Chooses tags for a product. Tags are also created, edited and deleted here. */
export function TagMultiSelect(props: TagMultiSelectProps) {
  return (
    <AsyncBoundary
      loadingFallback={
        <Button variant="outline" className="w-full justify-start" disabled>
          Loading tags...
        </Button>
      }
      errorFallback={
        <Button variant="outline" className="w-full justify-start" disabled>
          Could not load the tags
        </Button>
      }
    >
      <TagMultiSelectContent {...props} />
    </AsyncBoundary>
  );
}

function TagMultiSelectContent({ id, value, onChange }: TagMultiSelectProps) {
  const queryClient = useQueryClient();
  const { data: tags } = useSuspenseQuery(
    adminApi.tags.getAll.queryOptions({ select: (response) => response.body }),
  );
  const create = useMutation(adminApi.tags.create.mutationOptions());
  const update = useMutation(adminApi.tags.update.mutationOptions());

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [newColor, setNewColor] = useState(defaultNewTagColor);
  const [editing, setEditing] = useState<{ id: number; name: string; color: string } | null>(null);
  const [deleting, setDeleting] = useState<Tag | null>(null);

  const selectedTags = tags.filter((tag) => value.includes(tag.id));
  const query = search.trim();
  const filteredTags = query
    ? tags.filter((tag) => tag.name.toLowerCase().includes(query.toLowerCase()))
    : tags;
  const hasExactMatch = tags.some((tag) => tag.name.toLowerCase() === query.toLowerCase());

  const toggleTag = (tagId: number) =>
    onChange(value.includes(tagId) ? value.filter((v) => v !== tagId) : [...value, tagId]);
  const removeSelected = (tagId: number) => onChange(value.filter((v) => v !== tagId));
  const refreshTags = () => queryClient.invalidateQueries({ queryKey: adminApi.tags.key() });

  const createTag = async () => {
    if (!query || create.isPending) return;
    try {
      const { body } = await create.mutateAsync({ body: { name: query, color: newColor } });
      await refreshTags();
      onChange([...value, body.id]);
      setSearch("");
      setNewColor(defaultNewTagColor);
    } catch {
      notify.error("The tag could not be created");
    }
  };

  const saveEdit = async () => {
    const name = editing?.name.trim();
    if (!editing || !name || update.isPending) return;
    try {
      await update.mutateAsync({
        params: { id: editing.id },
        body: { name, color: editing.color },
      });
      await refreshTags();
      setEditing(null);
    } catch {
      notify.error("The tag could not be saved");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {selectedTags.length === 0 ? (
          <span className="text-sm text-muted-foreground">No tags selected</span>
        ) : (
          selectedTags.map((tag) => (
            <Badge
              key={tag.id}
              className="pr-0.5"
              style={{ backgroundColor: tag.color, color: readableTextColor(tag.color) }}
            >
              {tag.name}
              <Button
                variant="ghost"
                size="icon-xs"
                className="size-4 rounded-full hover:bg-foreground/20"
                onClick={() => removeSelected(tag.id)}
                aria-label={`Remove ${tag.name}`}
              >
                <XIcon />
              </Button>
            </Badge>
          ))
        )}
      </div>

      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setEditing(null);
        }}
      >
        <PopoverTrigger
          render={<Button id={id} variant="outline" className="w-full justify-start" />}
        >
          <PlusIcon data-icon="inline-start" />
          Add or manage tags...
        </PopoverTrigger>

        <PopoverContent className="w-80 p-0" align="start">
          {editing ? (
            <div className="flex flex-col gap-3 p-3">
              <p className="text-xs text-muted-foreground">Edit the tag's label and color.</p>
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={editing.color}
                  onChange={(event) => setEditing({ ...editing, color: event.target.value })}
                  className="size-9 shrink-0 cursor-pointer p-1"
                  aria-label="Tag color"
                />
                <Input
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                  placeholder="Tag label"
                  aria-label="Tag label"
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    void saveEdit();
                  }}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={() => void saveEdit()} disabled={update.isPending}>
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Search or create a tag..."
                value={search}
                onValueChange={setSearch}
              />
              <CommandList>
                {filteredTags.length === 0 && !query ? (
                  <CommandEmpty>No tags yet.</CommandEmpty>
                ) : null}

                <CommandGroup>
                  {filteredTags.map((tag) => (
                    <CommandItem
                      key={tag.id}
                      value={String(tag.id)}
                      data-checked={value.includes(tag.id)}
                      onSelect={() => toggleTag(tag.id)}
                    >
                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: tag.color }}
                      />
                      <span className="truncate">{tag.name}</span>
                      <span className="ml-auto flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Edit ${tag.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditing({ id: tag.id, name: tag.name, color: tag.color });
                          }}
                        >
                          <PencilIcon />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="text-destructive"
                          aria-label={`Delete ${tag.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setOpen(false);
                            setDeleting(tag);
                          }}
                        >
                          <TrashIcon />
                        </Button>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>

                {query && !hasExactMatch ? (
                  <CommandGroup>
                    <div className="flex items-center gap-2 px-2 py-1.5">
                      <Input
                        type="color"
                        value={newColor}
                        onChange={(event) => setNewColor(event.target.value)}
                        className="size-8 shrink-0 cursor-pointer p-1"
                        aria-label="New tag color"
                      />
                      <Button
                        variant="ghost"
                        className="min-w-0 flex-1 justify-start"
                        onClick={() => void createTag()}
                        disabled={create.isPending}
                      >
                        <PlusIcon data-icon="inline-start" />
                        <span className="truncate">Create "{query}"</span>
                      </Button>
                    </div>
                  </CommandGroup>
                ) : null}
              </CommandList>
            </Command>
          )}
        </PopoverContent>
      </Popover>

      <TagDeleteDialog
        tag={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={removeSelected}
      />
    </div>
  );
}
