import type { InferClientResponse } from "@better-rest/core";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { PlusIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

import { AsyncBoundary } from "@/components/async-boundary.tsx";
import { DeleteEntityDialog } from "@/components/delete-entity-dialog.tsx";
import { EntityFormDialog } from "@/components/entity-form-dialog.tsx";
import { ImageGrid, ImageGridSkeleton } from "@/components/image-grid.tsx";
import { AspectRatio } from "@/components/shadcn/aspect-ratio";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { ImageForm, nullIfBlank } from "./image-form.tsx";
import { UploadImageDialog } from "./upload-image-dialog.tsx";

type ImageListItem = InferClientResponse<typeof adminApi.images.getAll.fetch>["body"][number];

export function ImagesPage() {
  return (
    <AsyncBoundary
      loadingFallback={
        <div className="px-4 pb-6 lg:px-6">
          <ImageGridSkeleton count={24} />
        </div>
      }
    >
      <ImagesContent />
    </AsyncBoundary>
  );
}

function ImagesContent() {
  const queryClient = useQueryClient();
  const [editId, setEditId] = useState<number | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ImageListItem | null>(null);
  const [search, setSearch] = useState("");
  const { data: images } = useSuspenseQuery(
    adminApi.images.getAll.queryOptions({ select: (response) => response.body }),
  );

  const query = search.trim().toLowerCase();
  const filteredImages = images.filter((image) => (image.name ?? "").toLowerCase().includes(query));
  const refresh = () => queryClient.invalidateQueries({ queryKey: adminApi.images.key() });

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search images by name"
          aria-label="Search images by name"
          className="max-w-md"
        />
        <Button onClick={() => setIsUploadOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Add image
        </Button>
      </div>

      <ImageGrid
        items={filteredImages.map((image) => ({ ...image, alt: image.name ?? "" }))}
        renderItem={(image) => (
          <div key={image.id} className="group relative overflow-hidden rounded-xl border bg-card">
            <button
              type="button"
              className="block size-full"
              aria-label={`Edit image ${image.name ?? `#${image.id}`}`}
              onClick={() => setEditId(image.id)}
            >
              <AspectRatio ratio={1}>
                <img
                  src={image.url}
                  alt={image.alt}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </AspectRatio>
            </button>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute top-2 right-2 text-destructive opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
              onClick={() => setDeleteTarget(image)}
              aria-label={`Delete image ${image.name ?? `#${image.id}`}`}
            >
              <TrashIcon />
            </Button>
          </div>
        )}
      />
      {filteredImages.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">No images found.</p>
      ) : null}

      <UploadImageDialog
        open={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploaded={() => {
          setIsUploadOpen(false);
          void refresh();
        }}
      />

      <EntityFormDialog
        open={editId !== null}
        onOpenChange={() => setEditId(null)}
        title="Edit image"
        description="Update the name and alt text of this image."
      >
        {editId === null ? null : (
          <AsyncBoundary>
            <EditImageForm
              imageId={editId}
              onSaved={() => {
                setEditId(null);
                void refresh();
              }}
            />
          </AsyncBoundary>
        )}
      </EntityFormDialog>

      <DeleteEntityDialog
        remove={adminApi.images.delete.mutationOptions()}
        entityLabel="Image"
        target={deleteTarget}
        getEntityName={(image) => image.name ?? `Image #${image.id}`}
        onDeleteSuccess={() => {
          setDeleteTarget(null);
          void refresh();
        }}
      />
    </div>
  );
}

function EditImageForm({ imageId, onSaved }: { imageId: number; onSaved: () => void }) {
  const update = useMutation(adminApi.images.update.mutationOptions());
  const { data: image } = useSuspenseQuery(
    adminApi.images.getById.queryOptions({
      request: { params: { id: imageId } },
      select: (response) => response.body,
    }),
  );

  return (
    <ImageForm
      defaultValues={{ name: image.name ?? "", alt: image.alt ?? "" }}
      submitLabel="Save changes"
      onSubmit={async (values) => {
        try {
          await update.mutateAsync({
            params: { id: imageId },
            body: { name: nullIfBlank(values.name), alt: nullIfBlank(values.alt) },
          });
          notify.success("Image updated");
          onSaved();
        } catch {
          notify.error("The image could not be saved");
        }
      }}
    >
      <img
        src={image.url}
        alt={image.alt ?? ""}
        className="max-h-48 w-fit rounded-lg border object-contain"
      />
    </ImageForm>
  );
}
