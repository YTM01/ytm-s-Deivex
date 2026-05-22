import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth-server";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { UserMenu } from "@/components/UserMenu";
import { isAdminUser } from "@/lib/newsletter-recipients";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let user;
  try {
    user = await getUser();
  } catch {
    redirect("/login");
  }

  if (!user) {
    redirect("/login");
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <AppSidebar isAdmin={isAdminUser(user)} />
      <SidebarInset>
        <header className="flex h-12 items-center justify-between border-b px-4">
          <SidebarTrigger />
          <UserMenu user={user} />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
