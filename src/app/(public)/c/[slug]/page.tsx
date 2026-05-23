"use client";

import { useEffect } from "react";
import Home from "../../page";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignHomePage({ params }: { params: { slug: string } }) {
  useEffect(() => {
    setCampaignSlug(params.slug);
  }, [params.slug]);

  return <Home />;
}
