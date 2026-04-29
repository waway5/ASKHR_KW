import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen">
      <Sidebar
        userName={session.user?.name || "User"}
        userRole={(session.user as any)?.role || "employee"}
      />
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
