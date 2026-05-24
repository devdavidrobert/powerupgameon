import CampaignChallengeClient from "./CampaignChallengeClient";

export default async function CampaignHomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CampaignChallengeClient slug={slug} />;
}
