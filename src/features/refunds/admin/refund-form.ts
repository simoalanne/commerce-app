import * as z from "zod";

export const REFUND_CONFIRM_TEXT = "REFUND";

export const RefundFormSchema = z.object({
  reason: z.string().trim().min(1, "Enter a reason").max(500, "At most 500 characters"),
  internalNotes: z.string().trim().max(1000, "At most 1000 characters"),
  confirmText: z
    .string()
    .refine((text) => text === REFUND_CONFIRM_TEXT, `Type ${REFUND_CONFIRM_TEXT} to confirm`),
});
