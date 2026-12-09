import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SessionGuard } from "@/components/auth/SessionGuard";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getAuthSession();

  if (!user) {
    redirect("/login");
  }

  const currentUser = user;

  return (
    <div className="h-screen h-[100dvh] overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <SessionGuard />

      {/* Responsive Dashboard Shell (Header + Mobile Drawer / Desktop Sidebar + Content) */}
      <DashboardShell user={currentUser}>
        {children}
      </DashboardShell>
    </div>
  );
}
