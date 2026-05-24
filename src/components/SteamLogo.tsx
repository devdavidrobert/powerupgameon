/** External logo — plain img avoids Next.js 16 image optimizer SSRF/remote rejections in dev. */
const STEAM_LOGO_URL =
  "https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png";

type SteamLogoProps = {
  className?: string;
};

export function SteamLogo({ className }: SteamLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={STEAM_LOGO_URL} alt="Steam Energy" className={className} />
  );
}
