import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn/alert-dialog";
import { Button } from "@/components/shadcn/button";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

type TagToDelete = { id: number; name: string; productCount?: number };

export function TagDeleteDialog({
  tag,
  onClose,
  onDeleted,
}: {
  tag: TagToDelete | null;
  onClose: () => void;
  onDeleted: (id: number) => void;
}) {
  const queryClient = useQueryClient();
  const remove = useMutation(adminApi.tags.delete.mutationOptions());

  const confirm = async () => {
    if (!tag) return;
    try {
      await remove.mutateAsync({ params: { id: tag.id } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminApi.tags.key() }),
        queryClient.invalidateQueries({ queryKey: adminApi.products.key() }),
      ]);
      onDeleted(tag.id);
      onClose();
    } catch {
      notify.error("The tag could not be deleted");
    }
  };

  return (
    <AlertDialog open={tag !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete tag "{tag?.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            {tag?.productCount
              ? `This tag is used by ${tag.productCount} ${
                  tag.productCount === 1 ? "product" : "products"
                }. Deleting it removes the tag from all of them.`
              : "This removes the tag from the library."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={() => void confirm()} disabled={remove.isPending}>
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
