export const reviewFilters = ["ALL", "PENDING", "APPROVED", "REJECTED"] as const;

export type ReviewFilter = (typeof reviewFilters)[number];
