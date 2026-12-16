import { adminApi } from "@/lib/admin-api.ts";
import { downloadBlob, getContentDispositionFilename } from "@/lib/download-blob.ts";
import { notify } from "@/lib/notify.ts";

import type { OrderRow } from "./order-types.ts";

export type RefundReceipt = OrderRow["refundReceipts"][number];

export const useOrderDownloads = () => {
  const downloadInvoice = async (orderId: number) => {
    try {
      const { body, headers } = await adminApi.orders.downloadInvoice.fetch({
        params: { id: orderId },
      });
      downloadBlob(
        body,
        getContentDispositionFilename(headers["content-disposition"]) ?? `invoice-${orderId}.pdf`,
      );
    } catch {
      notify.error(`Failed to download invoice for order #${orderId}`);
    }
  };

  const downloadRefundReceipt = async (orderId: number, receipt: RefundReceipt) => {
    try {
      const { body, headers } = await adminApi.orders.downloadRefundReceipt.fetch({
        params: { id: orderId, refundId: receipt.refundId },
      });
      downloadBlob(
        body,
        getContentDispositionFilename(headers["content-disposition"]) ??
          `refund-receipt-${receipt.number}.pdf`,
      );
    } catch {
      notify.error(`Failed to download refund receipt ${receipt.number}`);
    }
  };

  return { downloadInvoice, downloadRefundReceipt };
};
