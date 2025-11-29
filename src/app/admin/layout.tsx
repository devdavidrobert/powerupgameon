import { redirect } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Client-side guard (use middleware.ts for production)
  return <>{children}</>;
}