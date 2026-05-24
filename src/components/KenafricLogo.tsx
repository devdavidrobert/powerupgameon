const KENAFRIC_LOGO_URL =
  "https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png";

type KenafricLogoProps = {
  className?: string;
};

export function KenafricLogo({ className }: KenafricLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={KENAFRIC_LOGO_URL} alt="Kenafric" className={className} />
  );
}
