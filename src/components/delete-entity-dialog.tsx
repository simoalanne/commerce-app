import { isDefinedError } from "@better-rest/core";
import { useMutation } from "@tanstack/react-query";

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
import { notify } from "@/lib/notify.ts";

import type { DeleteOptions } from "./entity-page.tsx";

type EntityDeleteDialogProps<TTarget extends { id: number }> = {
  remove: DeleteOptions;
  entityLabel: string;
  target: TTarget | null;
  onDeleteSuccess: () => void;
  getEntityName: (target: TTarget) => string;
};

export function DeleteEntityDialog<TTarget extends { id: number }>({
  remove,
  entityLabel,
  target,
  onDeleteSuccess,
  getEntityName,
}: EntityDeleteDialogProps<TTarget>) {
  const deleteMutation = useMutation(remove);
  const entityName = target ? getEntityName(target) : undefined;

  const handleDelete = () => {
    if (!target) return;

    deleteMutation.mutate(
      { params: { id: target.id } },
      {
        onSuccess() {
          notify.success(`${entityLabel} "${entityName}" deleted`);
          onDeleteSuccess();
        },
        onError(error) {
          notify.error(
            isDefinedError(error) && error.code === "ENTITY_IN_USE"
              ? `${entityLabel} "${entityName}" cannot be deleted because it is still in use.`
              : `Something went wrong while deleting ${entityLabel.toLowerCase()}. Please try again.`,
          );
        },
      },
    );
  };

  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && onDeleteSuccess()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{entityName}"?</AlertDialogTitle>
          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
