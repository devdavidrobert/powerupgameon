import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { assertAdminAccess } from "@/lib/adminAuth";
import { verifyAdminSessionCookie } from "@/lib/firebaseAdmin";
import { AdminClientGuard } from "@/components/admin/AdminClientGuard";

const COOKIE = "steam_admin_session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE)?.value;
  if (!session) {
    redirect("/login?from=/admin");
  }

  try {
    const decoded = await verifyAdminSessionCookie(session);
    assertAdminAccess(decoded);
  } catch {
    redirect("/login?from=/admin");
  }

  return <AdminClientGuard>{children}</AdminClientGuard>;
}
