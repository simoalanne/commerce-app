import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shadcn/table";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";

import type { OrderDetail } from "./order-types.ts";

export function OrderItemsCard({ items }: { items: OrderDetail["items"] }) {
  const formatMoney = useFormatMoney();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Items</CardTitle>
        <CardDescription>
          {items.length} item{items.length === 1 ? "" : "s"} in this order
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Line total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-normal">
                    <div className="flex items-start gap-3">
                      {item.productImageUrl ? (
                        <img
                          src={item.productImageUrl}
                          alt={item.productName ?? item.sku}
                          className="size-12 shrink-0 rounded-md border object-cover"
                        />
                      ) : (
                        <div className="size-12 shrink-0 rounded-md border bg-muted" />
                      )}
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{item.productName ?? item.sku}</span>
                        <span className="text-xs text-muted-foreground">
                          Product ID: {item.productId ?? "-"}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div>{item.vendorName ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      Vendor ID: {item.vendorId ?? "-"}
                    </div>
                  </TableCell>
                  <TableCell>{item.sku}</TableCell>
                  <TableCell className="text-right">
                    {item.quantity}
                    {item.uncommittedQuantity > 0 ? (
                      <div className="text-xs font-medium text-warning">
                        {item.uncommittedQuantity} uncommitted
                      </div>
                    ) : null}
                    {item.refundedQuantity > 0 ? (
                      <div className="text-xs font-medium text-destructive">
                        {item.refundedQuantity} refunded
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right">{formatMoney(item.unitPriceCents)}</TableCell>
                  <TableCell className="text-right">
                    {formatMoney(item.unitPriceCents * item.quantity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
