import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog";
import type { OrderRow } from "@/features/orders/admin/order-types.ts";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";
import { adminApi } from "@/lib/admin-api.ts";

import { RefundRequestForm } from "./refund-request-form.tsx";
import { useRefundMutation } from "./use-refund-mutation.ts";

export function RefundOrderDialog({
  order,
  onOpenChange,
}: {
  order: OrderRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const formatMoney = useFormatMoney();
  const refund = useRefundMutation();
  const { data: detail } = useQuery(
    adminApi.orders.getById.queryOptions({
      request: order ? { params: { id: order.id } } : skipToken,
      select: (response) => response.body,
    }),
  );

  const close = () => {
    if (!refund.isPending) onOpenChange(false);
  };

  return (
    <Dialog open={order !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-5/6 overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Refund order #{order?.id}</DialogTitle>
          <DialogDescription>
            Create a refund request for specific order items. Total:{" "}
            {order ? formatMoney(order.totalCents) : ""}
          </DialogDescription>
        </DialogHeader>
        {detail && detail.id === order?.id ? (
          <RefundRequestForm
            // A fresh form for every order and every time the order changes.
            key={`${detail.id}-${detail.refundSummary.refundedAmountCents}-${detail.refundSummary.pendingAmountCents}`}
            order={detail}
            refund={refund}
            onClose={close}
            onCreated={() => {
              void queryClient.invalidateQueries({ queryKey: adminApi.orders.key() });
              onOpenChange(false);
            }}
          />
        ) : (
          <div className="py-8 text-sm text-muted-foreground">Loading order details...</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
