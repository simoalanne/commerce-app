import { Link, useRouterState } from "@tanstack/react-router";
import {
  ExternalLinkIcon,
  HouseIcon,
  ListIcon,
  type LucideIcon,
  PackageIcon,
  PlugIcon,
  SettingsIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  StoreIcon,
  TicketIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/shadcn/sidebar";
import { useSettings } from "@/features/settings/use-settings.ts";
import type { FileRoutesByTo } from "@/routeTree.gen.ts";

type AdminPath = Extract<keyof FileRoutesByTo, `/admin${string}`>;

type NavItem = {
  title: string;
  to: AdminPath;
  icon: LucideIcon;
  children?: { title: string; to: AdminPath }[];
};

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: "Store",
    items: [
      { title: "Overview", to: "/admin", icon: HouseIcon },
      { title: "Orders", to: "/admin/orders", icon: ShoppingCartIcon },
      {
        title: "Catalog",
        to: "/admin/products",
        icon: PackageIcon,
        children: [
          { title: "Products", to: "/admin/products" },
          { title: "Categories", to: "/admin/categories" },
          { title: "Vendors", to: "/admin/vendors" },
          { title: "Images", to: "/admin/images" },
          { title: "Legal documents", to: "/admin/legal-documents" },
        ],
      },
      {
        title: "Customers",
        to: "/admin/customers",
        icon: UsersIcon,
        children: [
          { title: "All customers", to: "/admin/customers" },
          { title: "Reviews", to: "/admin/customers/reviews" },
          { title: "Contact submissions", to: "/admin/customers/contact-submissions" },
        ],
      },
      { title: "Promotion codes", to: "/admin/promotion-codes", icon: TicketIcon },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Settings", to: "/admin/settings", icon: SettingsIcon },
      { title: "Webhooks", to: "/admin/webhooks", icon: PlugIcon },
      { title: "Action log", to: "/admin/action-log", icon: ListIcon },
      { title: "Admins", to: "/admin/admins", icon: ShieldCheckIcon },
    ],
  },
];

export function AdminSidebar(props: ComponentProps<typeof Sidebar>) {
  const settings = useSettings();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { setOpenMobile } = useSidebar();
  const closeOnMobile = () => setOpenMobile(false);
  const isCurrent = (to: AdminPath) => pathname === to;

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link to="/admin" onClick={closeOnMobile} />}>
              <StoreIcon />
              <span className="text-base font-semibold">{settings.storeName}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={!item.children && isCurrent(item.to)}
                      render={<Link to={item.to} onClick={closeOnMobile} />}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {item.children ? (
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.to}>
                            <SidebarMenuSubButton
                              isActive={isCurrent(child.to)}
                              render={<Link to={child.to} onClick={closeOnMobile} />}
                            >
                              <span>{child.title}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    ) : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link to="/" />}>
              <ExternalLinkIcon />
              <span>View store</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
