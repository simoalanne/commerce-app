import { type Control, Controller, type FieldValues, type Path } from "react-hook-form";

import type { DataTableColumn } from "@/components/data-table.tsx";
import { Badge } from "@/components/shadcn/badge";
import { Field, FieldDescription, FieldLabel } from "@/components/shadcn/field";
import { Switch } from "@/components/shadcn/switch";

type StorefrontValues = { storefrontVisibility: "ACTIVE" | "INACTIVE"; isFeatured: boolean };

/** Visibility and featuring, shared by the product and vendor forms. */
export function StorefrontFields<TFormValues extends FieldValues & StorefrontValues>({
  control,
}: {
  control: Control<TFormValues>;
}) {
  return (
    <>
      <Controller
        name={"storefrontVisibility" as Path<TFormValues>}
        control={control}
        render={({ field }) => (
          <Field orientation="horizontal">
            <FieldLabel htmlFor="storefront-visibility">Visible in the store</FieldLabel>
            <Switch
              id="storefront-visibility"
              checked={field.value === "ACTIVE"}
              onCheckedChange={(checked) => field.onChange(checked ? "ACTIVE" : "INACTIVE")}
            />
          </Field>
        )}
      />
      <Controller
        name={"isFeatured" as Path<TFormValues>}
        control={control}
        render={({ field }) => (
          <Field orientation="horizontal">
            <FieldLabel htmlFor="is-featured">Featured</FieldLabel>
            <Switch id="is-featured" checked={field.value} onCheckedChange={field.onChange} />
          </Field>
        )}
      />
      <FieldDescription>
        Featured items are highlighted. A hidden item stays hidden even when featured.
      </FieldDescription>
    </>
  );
}

/** Table columns for the same two fields. */
export const storefrontTableColumns = <
  TRow extends StorefrontValues,
>(): DataTableColumn<TRow>[] => [
  {
    id: "storefrontVisibility",
    accessorFn: (row) => row.storefrontVisibility,
    header: "Visibility",
    cell: ({ row }) =>
      row.original.storefrontVisibility === "ACTIVE" ? (
        <Badge variant="outline" className="text-success">
          Visible
        </Badge>
      ) : (
        <Badge variant="outline" className="text-muted-foreground">
          Hidden
        </Badge>
      ),
  },
  {
    id: "isFeatured",
    accessorFn: (row) => row.isFeatured,
    header: "Featured",
    cell: ({ row }) =>
      row.original.isFeatured ? <Badge variant="secondary">Featured</Badge> : null,
  },
];
