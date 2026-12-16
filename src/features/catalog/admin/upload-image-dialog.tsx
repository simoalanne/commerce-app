import { isDefinedError } from "@better-rest/core";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { EntityFormDialog } from "@/components/entity-form-dialog.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { ImageForm, nullIfBlank } from "./image-form.tsx";

const acceptedFileTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];

const formatFileSize = (sizeBytes: number) =>
  sizeBytes < 1024 * 1024
    ? `${Math.max(1, Math.round(sizeBytes / 1024))} KB`
    : `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;

export function UploadImageDialog({
  open,
  onClose,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
}) {
  return (
    <EntityFormDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Add image"
      description="Upload an image and name it for later reuse."
    >
      <UploadImageForm onUploaded={onUploaded} />
    </EntityFormDialog>
  );
}

function UploadImageForm({ onUploaded }: { onUploaded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const getPresignedUrl = useMutation(adminApi.images.getPresignedUrl.mutationOptions());
  const create = useMutation(adminApi.images.create.mutationOptions());

  const upload = async (values: { name?: string | null; alt?: string | null }) => {
    if (!file) {
      notify.error("Choose an image file first");
      return;
    }
    if (!acceptedFileTypes.includes(file.type)) {
      notify.error("Only JPG, PNG, WebP and AVIF images are supported");
      return;
    }

    try {
      // The URL is signed for exactly this content type and size.
      const { body: session } = await getPresignedUrl.mutateAsync({
        body: { contentType: file.type, contentLength: file.size },
      });
      const response = await fetch(session.uploadUrl, {
        method: session.uploadMethod,
        headers: session.uploadHeaders,
        body: file,
      });
      if (!response.ok) throw new Error(`The upload failed with status ${response.status}`);

      await create.mutateAsync({
        body: {
          objectKey: session.objectKey,
          name: nullIfBlank(values.name),
          alt: nullIfBlank(values.alt),
        },
      });
      notify.success("Image uploaded");
      onUploaded();
    } catch (error) {
      if (isDefinedError(error) && error.code === "IMAGE_UPLOAD_INVALID_CONTENT_TYPE") {
        notify.error("Only JPG, PNG, WebP and AVIF images are supported");
      } else if (isDefinedError(error) && error.code === "IMAGE_UPLOAD_TOO_LARGE") {
        notify.error("The image is larger than 10 MB");
      } else {
        notify.error("The image could not be uploaded");
      }
    }
  };

  return (
    <ImageForm defaultValues={{ name: "", alt: "" }} submitLabel="Upload image" onSubmit={upload}>
      <Field>
        <FieldLabel htmlFor="image-upload-file">Image file</FieldLabel>
        <Input
          id="image-upload-file"
          type="file"
          accept={acceptedFileTypes.join(",")}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <FieldDescription>
          {file
            ? `Selected: ${file.name} (${formatFileSize(file.size)})`
            : "JPG, PNG, WebP or AVIF, up to 10 MB."}
        </FieldDescription>
      </Field>
    </ImageForm>
  );
}
