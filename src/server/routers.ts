import { adminActionLogsRoutes } from "@/features/admin-log/admin-action-logs.admin.routes.ts";
import { adminsRoutes } from "@/features/admins/admins.admin.routes.ts";
import { categoriesRoutes as adminCategoriesRoutes } from "@/features/catalog/categories.admin.routes.ts";
import { categoriesRoutes } from "@/features/catalog/categories.store.routes.ts";
import { imagesRoutes } from "@/features/catalog/images.admin.routes.ts";
import { productsRoutes as adminProductsRoutes } from "@/features/catalog/products.admin.routes.ts";
import { productsRoutes } from "@/features/catalog/products.store.routes.ts";
import { searchRoutes } from "@/features/catalog/search.store.routes.ts";
import { tagsRoutes } from "@/features/catalog/tags.admin.routes.ts";
import { vendorsRoutes as adminVendorsRoutes } from "@/features/catalog/vendors.admin.routes.ts";
import { vendorsRoutes } from "@/features/catalog/vendors.store.routes.ts";
import { checkoutRoutes } from "@/features/checkout/checkout.store.routes.ts";
import { contactSubmissionsRoutes as adminContactSubmissionsRoutes } from "@/features/contact/contact-submissions.admin.routes.ts";
import { contactSubmissionsRoutes } from "@/features/contact/contact-submissions.store.routes.ts";
import { accountRoutes } from "@/features/customers/account.store.routes.ts";
import { addressesRoutes } from "@/features/customers/addresses.store.routes.ts";
import { customersRoutes } from "@/features/customers/customers.admin.routes.ts";
import { exportDataRoute } from "@/features/customers/export-data.store.routes.ts";
import { legalDocumentsRoutes as adminLegalDocumentsRoutes } from "@/features/legal-documents/legal-documents.admin.routes.ts";
import { legalDocumentsRoutes } from "@/features/legal-documents/legal-documents.store.routes.ts";
import { ordersRoutes as adminOrdersRoutes } from "@/features/orders/orders.admin.routes.ts";
import { ordersRoutes } from "@/features/orders/orders.store.routes.ts";
import { promotionCodesRoutes } from "@/features/promotions/promotion-codes.admin.routes.ts";
import { orderReviewsRoutes } from "@/features/reviews/order-reviews.store.routes.ts";
import { reviewsRoutes as adminReviewsRoutes } from "@/features/reviews/reviews.admin.routes.ts";
import { reviewsRoutes } from "@/features/reviews/reviews.store.routes.ts";
import { settingsRoutes as adminSettingsRoutes } from "@/features/settings/settings.admin.routes.ts";
import { settingsRoutes } from "@/features/settings/settings.store.routes.ts";
import { summaryRoutes } from "@/features/summary/summary.admin.routes.ts";
import { webhooksRoutes } from "@/features/webhooks/webhooks.admin.routes.ts";

/** What the store's pages, the assistant and MCP can call. */
export const storeRouter = {
  account: accountRoutes,
  addresses: addressesRoutes,
  categories: categoriesRoutes,
  checkout: checkoutRoutes,
  contactSubmissions: contactSubmissionsRoutes,
  exportData: exportDataRoute,
  legalDocuments: legalDocumentsRoutes,
  orderReviews: orderReviewsRoutes,
  orders: ordersRoutes,
  products: productsRoutes,
  reviews: reviewsRoutes,
  search: searchRoutes,
  settings: settingsRoutes,
  vendors: vendorsRoutes,
};

export const adminRouter = {
  adminActionLogs: adminActionLogsRoutes,
  admins: adminsRoutes,
  categories: adminCategoriesRoutes,
  contactSubmissions: adminContactSubmissionsRoutes,
  customers: customersRoutes,
  images: imagesRoutes,
  legalDocuments: adminLegalDocumentsRoutes,
  orders: adminOrdersRoutes,
  products: adminProductsRoutes,
  promotionCodes: promotionCodesRoutes,
  reviews: adminReviewsRoutes,
  settings: adminSettingsRoutes,
  summary: summaryRoutes,
  tags: tagsRoutes,
  vendors: adminVendorsRoutes,
  webhooks: webhooksRoutes,
};
