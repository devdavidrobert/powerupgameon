"use client";

type PlayerExitButtonProps = {
  label: string;
  url?: string;
  fallbackHref?: string;
  onFallbackClick?: () => void;
  className?: string;
};

export default function PlayerExitButton({
  label,
  url,
  fallbackHref,
  onFallbackClick,
  className,
}: PlayerExitButtonProps) {
  const handleClick = () => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    if (onFallbackClick) {
      onFallbackClick();
      return;
    }
    if (fallbackHref) {
      window.location.href = fallbackHref;
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        className ??
        "w-full py-4 bg-slate-900 text-white font-bold uppercase tracking-widest rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
      }
    >
      {label}
    </button>
  );
}
