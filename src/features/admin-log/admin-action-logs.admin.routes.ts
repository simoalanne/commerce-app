import { adminRoute } from "@/server/base.ts";

const ENTRY_LIMIT = 1000;

export const adminActionLogsRoutes = {
  getAll: adminRoute.get("/admin-action-logs").handler(async ({ context }) => {
    const logs = await context.db.query.adminActionLog.findMany({
      orderBy: { createdAt: "desc" },
      limit: ENTRY_LIMIT,
      with: { adminAccount: { columns: {}, with: { user: { columns: { email: true } } } } },
    });

    return logs.map(({ adminAccount, ...log }) => ({
      ...log,
      adminEmail: adminAccount?.user.email ?? null,
    }));
  }),
};
