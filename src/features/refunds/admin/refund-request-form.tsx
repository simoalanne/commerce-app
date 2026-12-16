import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormTextField } from "@/components/form-text-field.tsx";
import { Button } from "@/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { DialogFooter } from "@/components/shadcn/dialog";
import { FieldGroup } from "@/components/shadcn/field";
import { Spinner } from "@/components/shadcn/spinner";
import { Table, TableBody, TableCell, TableRow } from "@/components/shadcn/table";
import type { OrderDetail } from "@/features/orders/admin/order-types.ts";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";
import { notify } from "@/lib/notify.ts";

import {
  buildRefundLines,
  isAllRemainingSelected,
  type ItemRefunds,
  selectAllRemaining,
  sumRefundCents,
} from "./refund-calculation.ts";
import { getRefundErrorMessage } from "./refund-errors.ts";
import { REFUND_CONFIRM_TEXT, RefundFormSchema } from "./refund-form.ts";
import { RefundItemsTable } from "./refund-items-table.tsx";
import { useRefundMutation } from "./use-refund-mutation.ts";

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

const languageLabel = (locale: string) => {
  try {
    return languageNames.of(locale) ?? locale;
  } catch {
    // Not a valid BCP 47 tag.
    return locale;
  }
};

type RefundMutation = ReturnType<typeof useRefundMutation>;

export function RefundRequestForm({
  order,
  refund,
  onClose,
  onCreated,
}: {
  order: OrderDetail;
  refund: RefundMutation;
  onClose: () => void;
  onCreated: () => void;
}) {
  const formatMoney = useFormatMoney();
  const [refunds, setRefunds] = useState<ItemRefunds>({});
  const form = useForm({
    resolver: zodResolver(RefundFormSchema),
    defaultValues: { reason: "", internalNotes: "", confirmText: "" },
  });

  const { refundability } = order;
  const refundableItems = refundability.items;
  const lines = buildRefundLines(refundableItems, refunds);
  const totalCents = sumRefundCents(lines);
  const locked = refund.isPending || !refundability.canCreateRefund;
  const allSelected = isAllRemainingSelected(refundableItems, refunds);

  const submit = form.handleSubmit(async (values) => {
    try {
      await refund.mutateAsync({
        params: { id: order.id },
        body: {
          reason: values.reason,
          internalNotes: values.internalNotes || undefined,
          items: lines,
        },
      });
      notify.success(`Refund request queued for order #${order.id}`);
      onCreated();
    } catch (error) {
      notify.error(
        `Refund request failed for order #${order.id}`,
        getRefundErrorMessage(
          error instanceof Error ? error.message : undefined,
          "Something went wrong. Please try again.",
        ),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      {refundability.canCreateRefund ? null : (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {getRefundErrorMessage(
            refundability.blockedReason,
            "This order cannot be refunded right now.",
          )}
          {refundability.pendingRefund ? (
            <span>
              {" "}
              Pending refund #{refundability.pendingRefund.id}:{" "}
              {formatMoney(refundability.pendingRefund.totalAmountCents)}
            </span>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted p-3">
        <div className="text-sm">
          <div className="font-medium">Refund remaining balance</div>
          <div className="text-muted-foreground">Select all remaining refundable items.</div>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={locked}
          onClick={() => setRefunds(allSelected ? {} : selectAllRemaining(refundableItems))}
        >
          {allSelected ? "Clear selection" : "Select all remaining"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
          <CardDescription>Select remaining refundable item quantities and amounts</CardDescription>
        </CardHeader>
        <CardContent>
          <RefundItemsTable
            order={order}
            refunds={refunds}
            onChange={setRefunds}
            disabled={locked}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Refund amount</CardTitle>
          <CardDescription>Total derived from selected refund targets</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>Items</TableCell>
                <TableCell className="text-right font-medium">{formatMoney(totalCents)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-semibold">
                  Total refund
                  {totalCents > 0 ? null : (
                    <p className="text-xs font-normal text-destructive">
                      Select at least one item to refund.
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatMoney(totalCents)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Confirmation</CardTitle>
          <CardDescription>
            Customer ordered in {languageLabel(order.preferredLocale)}. Write the customer-visible
            reason in that language.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <FormTextField
              name="reason"
              control={form.control}
              label="Refund reason"
              placeholder="Customer-visible reason"
              textarea
              disabled={locked}
            />
            <FormTextField
              name="internalNotes"
              control={form.control}
              label="Internal notes (optional)"
              placeholder="Visible to staff only"
              textarea
              disabled={locked}
            />
            <FormTextField
              name="confirmText"
              control={form.control}
              label={`Type ${REFUND_CONFIRM_TEXT} to confirm`}
              placeholder={REFUND_CONFIRM_TEXT}
              disabled={locked}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <DialogFooter className="sm:justify-between">
        <Button type="button" variant="outline" onClick={onClose} disabled={refund.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" disabled={locked || totalCents <= 0}>
          {refund.isPending ? <Spinner data-icon="inline-start" /> : null}
          {refund.isPending ? "Queueing..." : "Queue refund request"}
        </Button>
      </DialogFooter>
    </form>
  );
}
