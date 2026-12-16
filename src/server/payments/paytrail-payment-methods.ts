import { logger } from "@/server/logger.ts";

import { paytrailRequest, type PaytrailCredentials } from "./paytrail-request.ts";
import type { PaymentMethod } from "./provider.ts";

type PaytrailPaymentMethodsResponse = {
  groups?: {
    id?: string;
    name?: string;
    icon?: string;
    providers?: {
      id?: string;
      name?: string;
      icon?: string;
      svg?: string;
    }[];
  }[];
  providers?: {
    id?: string;
    name?: string;
    icon?: string;
    svg?: string;
  }[];
};

const isHttpsUrl = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const normalizePaymentMethods = (payload: PaytrailPaymentMethodsResponse): PaymentMethod[] => {
  const groups = Array.isArray(payload.groups) ? payload.groups : [];
  const groupedProviders = groups.flatMap((group) => {
    const groupId = group.id ?? "unknown";
    const groupName = group.name ?? "Other";
    const providers = Array.isArray(group.providers) ? group.providers : [];

    return providers.flatMap((provider, index) => {
      const imageUrl = provider.svg ?? provider.icon ?? group.icon;
      if (!imageUrl || !isHttpsUrl(imageUrl)) return [];

      const id = provider.id ?? provider.name ?? `${groupId}-${index}`;
      const name = provider.name ?? provider.id ?? "Payment method";

      return [
        {
          id,
          name,
          imageUrl,
          group: {
            id: groupId,
            name: groupName,
          },
        },
      ];
    });
  });

  if (groupedProviders.length > 0) return groupedProviders;

  const providers = Array.isArray(payload.providers) ? payload.providers : [];
  return providers.flatMap((provider, index) => {
    const imageUrl = provider.svg ?? provider.icon;
    if (!imageUrl || !isHttpsUrl(imageUrl)) return [];

    const id = provider.id ?? provider.name ?? `provider-${index}`;
    const name = provider.name ?? provider.id ?? "Payment method";

    return [
      {
        id,
        name,
        imageUrl,
        group: null,
      },
    ];
  });
};

const fetchPaymentMethods = async (credentials: PaytrailCredentials) => {
  const response = await paytrailRequest(credentials, {
    method: "GET",
    path: "/merchants/grouped-payment-providers",
  });
  if (!response.ok) {
    throw new Error(`Paytrail payment methods: ${response.status} ${await response.text()}`);
  }
  return normalizePaymentMethods((await response.json()) as PaytrailPaymentMethodsResponse);
};

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Reads the merchant's payment methods at most once a day. On failure checkout
 * still works, without their logos.
 */
export const createPaytrailPaymentMethods = (credentials: PaytrailCredentials) => {
  let cached: PaymentMethod[] = [];
  let expiresAt = 0;
  let inFlight: Promise<PaymentMethod[]> | null = null;

  const refresh = async () => {
    try {
      cached = await fetchPaymentMethods(credentials);
      expiresAt = Date.now() + CACHE_TTL_MS;
    } catch (error) {
      logger.error("Paytrail payment methods could not be read", { error: String(error) });
    } finally {
      inFlight = null;
    }
    return cached;
  };

  return async () => (expiresAt > Date.now() ? cached : (inFlight ??= refresh()));
};
