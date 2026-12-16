import { Checkbox } from "@/components/shadcn/checkbox";
import { Input } from "@/components/shadcn/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shadcn/table";
import type { OrderDetail } from "@/features/orders/admin/order-types.ts";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";

import {
  type ItemRefunds,
  setItemSelected,
  setRefundAmount,
  setRefundQuantity,
  setRestockQuantity,
  unitsToCents,
} from "./refund-calculation.ts";

export function RefundItemsTable({
  order,
  refunds,
  onChange,
  disabled,
}: {
  order: OrderDetail;
  refunds: ItemRefunds;
  onChange: (refunds: ItemRefunds) => void;
  disabled: boolean;
}) {
  const formatMoney = useFormatMoney();
  const refundableById = new Map(order.refundability.items.map((item) => [item.orderItemId, item]));

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10" />
            <TableHead>Item</TableHead>
            <TableHead className="text-right">Original qty</TableHead>
            <TableHead className="text-right">Refundable qty</TableHead>
            <TableHead className="text-right">Refund qty</TableHead>
            <TableHead className="text-right">Restock qty</TableHead>
            <TableHead className="text-right">Unit price</TableHead>
            <TableHead className="text-right">Refund</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item) => {
            const refundable = refundableById.get(item.id);
            if (!refundable) return null;

            const name = item.productName ?? item.sku;
            const refund = refunds[item.id];
            const amountCents = Math.min(
              refund?.amountCents ?? 0,
              refundable.refundableAmountCents,
            );
            const amountDisabled = disabled || refundable.refundableAmountCents <= 0;
            const quantityDisabled = disabled || refundable.refundableQuantity <= 0;
            const restockDisabled = amountDisabled || amountCents <= 0 || quantityDisabled;

            return (
              <TableRow key={item.id}>
                <TableCell>
                  <Checkbox
                    aria-label={`Refund ${name}`}
                    checked={amountCents > 0}
                    onCheckedChange={(checked) =>
                      onChange(setItemSelected(refunds, refundable, checked))
                    }
                    disabled={amountDisabled}
                  />
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div className="font-medium">{name}</div>
                  <div className="text-xs text-muted-foreground">
                    {item.sku}
                    {item.uncommittedQuantity > 0
                      ? ` • ${item.uncommittedQuantity} uncommitted`
                      : ""}
                  </div>
                </TableCell>
                <TableCell className="text-right">{item.quantity}</TableCell>
                <TableCell className="text-right">{refundable.refundableQuantity}</TableCell>
                <TableCell>
                  <Input
                    aria-label={`Refund quantity for ${name}`}
                    className="ml-auto w-20 text-right"
                    type="number"
                    min={0}
                    step={1}
                    max={refundable.refundableQuantity}
                    value={refund?.quantity ?? 0}
                    onChange={(event) => {
                      const raw = Number(event.target.value);
                      onChange(
                        setRefundQuantity(
                          refunds,
                          refundable,
                          item.unitPriceCents,
                          Number.isNaN(raw) ? 0 : raw,
                        ),
                      );
                    }}
                    disabled={quantityDisabled}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Restock quantity for ${name}`}
                    className="ml-auto w-20 text-right"
                    type="number"
                    min={0}
                    step={1}
                    max={refundable.refundableQuantity}
                    value={refund?.restockQuantity ?? ""}
                    onChange={(event) => {
                      const raw = Number(event.target.value);
                      onChange(
                        setRestockQuantity(
                          refunds,
                          refundable,
                          event.target.value === "" || Number.isNaN(raw) ? null : raw,
                        ),
                      );
                    }}
                    disabled={restockDisabled}
                  />
                </TableCell>
                <TableCell className="text-right">{formatMoney(item.unitPriceCents)}</TableCell>
                <TableCell>
                  <Input
                    aria-label={`Refund amount for ${name}`}
                    className="ml-auto w-28 text-right"
                    type="number"
                    min={0}
                    step={0.01}
                    max={refundable.refundableAmountCents / 100}
                    value={amountCents > 0 ? amountCents / 100 : ""}
                    onChange={(event) => {
                      const raw = Number(event.target.value);
                      onChange(
                        setRefundAmount(
                          refunds,
                          refundable,
                          Number.isNaN(raw) ? 0 : unitsToCents(raw),
                        ),
                      );
                    }}
                    disabled={amountDisabled}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
