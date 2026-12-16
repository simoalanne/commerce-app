import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ImageIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

import { ImageGrid } from "@/components/image-grid.tsx";
import { Button } from "@/components/shadcn/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";
import { Field, FieldLabel } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";
import { adminApi } from "@/lib/admin-api.ts";
import { cn } from "@/lib/utils.ts";

/** Chooses images from the library, by ID. */
export function ImagePicker({
  value,
  onChange,
  label = "Images",
  multiple = true,
}: {
  value: number[];
  onChange: (value: number[]) => void;
  label?: string;
  multiple?: boolean;
}) {
  const { data: images = [] } = useQuery(
    adminApi.images.getAll.queryOptions({ select: (response) => response.body }),
  );
  const [query, setQuery] = useState("");

  const selected = value.flatMap((id) => images.find((image) => image.id === id) ?? []);
  const matching = images.filter((image) =>
    (image.name ?? "").toLowerCase().includes(query.trim().toLowerCase()),
  );

  const toggle = (id: number) => {
    if (value.includes(id)) onChange(value.filter((selectedId) => selectedId !== id));
    else onChange(multiple ? [...value, id] : [id]);
  };

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {selected.length > 0 ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {selected.map((image) => (
            <div key={image.id} className="relative overflow-hidden rounded-lg border">
              <img
                src={image.url}
                alt={image.name ?? ""}
                loading="lazy"
                className="aspect-square size-full object-cover"
              />
              <Button
                variant="secondary"
                size="icon-sm"
                className="absolute top-1.5 right-1.5"
                aria-label={`Remove ${image.name ?? `image ${image.id}`}`}
                onClick={() => toggle(image.id)}
              >
                <TrashIcon />
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      <Dialog onOpenChange={(open) => !open && setQuery("")}>
        <DialogTrigger render={<Button variant="outline" className="w-fit" />}>
          <ImageIcon data-icon="inline-start" />
          {multiple ? "Choose images" : "Choose an image"}
        </DialogTrigger>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{multiple ? "Choose images" : "Choose an image"}</DialogTitle>
            <DialogDescription>Images are uploaded and named on the Images page.</DialogDescription>
          </DialogHeader>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name"
            aria-label="Search images by name"
          />
          <div className="max-h-96 overflow-y-auto p-1">
            <ImageGrid
              className="grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-4"
              items={matching.map((image) => ({ ...image, alt: image.name ?? "" }))}
              renderItem={(image) => {
                const isSelected = value.includes(image.id);
                return (
                  <button
                    key={image.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggle(image.id)}
                    className={cn(
                      "relative overflow-hidden rounded-lg border outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      isSelected && "border-primary ring-2 ring-primary",
                    )}
                  >
                    <img
                      src={image.url}
                      alt={image.alt || `Image ${image.id}`}
                      loading="lazy"
                      className="aspect-square size-full object-cover"
                    />
                    {isSelected ? (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-primary p-1 text-primary-foreground">
                        <CheckIcon className="size-3.5" />
                      </span>
                    ) : null}
                  </button>
                );
              }}
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button />}>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Field>
  );
}
