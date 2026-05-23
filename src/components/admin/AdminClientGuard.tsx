"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { hasAdminCampaignSelected } from "@/lib/campaign";

const CAMPAIGN_HUB_PATHS = new Set(["/admin", "/admin/campaigns"]);

export function AdminClientGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/campaigns") {
      router.replace("/admin");
      return;
    }

    if (CAMPAIGN_HUB_PATHS.has(pathname)) {
      setReady(true);
      return;
    }

    if (!hasAdminCampaignSelected()) {
      router.replace("/admin");
      return;
    }

    setReady(true);
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-900 rounded-full" />
      </div>
    );
  }

  return <>{children}</>;
}
