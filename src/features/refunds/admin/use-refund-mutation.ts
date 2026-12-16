import { useMutation } from "@tanstack/react-query";

import { adminApi } from "@/lib/admin-api.ts";

export const useRefundMutation = () => useMutation(adminApi.orders.refund.mutationOptions());
