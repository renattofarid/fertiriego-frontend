import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import HeaderComponent from "./header";
import { AuthInitializer } from "./AuthInitializer";

interface Props {
  children: React.ReactNode;
}

export default function LayoutComponent({ children }: Props) {
  return (
    <SidebarProvider
      style={{ "--sidebar-width": "18rem" } as React.CSSProperties}
    >
      <AuthInitializer />
      <AppSidebar />
      <SidebarInset className="overflow-auto">
        <HeaderComponent />
        <div className="flex flex-1 flex-col gap-4 p-2 w-full">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
