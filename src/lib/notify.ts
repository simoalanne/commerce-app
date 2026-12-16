import { toast } from "@/components/shadcn/toast";

/** Short notifications, shown by the Toaster in the root layout. */
export const notify = {
  success: (title: string, description?: string) =>
    toast.add({ title, description, type: "success" }),
  error: (title: string, description?: string) =>
    toast.add({ title, description, type: "error", priority: "high" }),
};
