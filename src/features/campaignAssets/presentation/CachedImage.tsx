"use client";

import type { ImgHTMLAttributes } from "react";
import { useCachedAssetUrl } from "../application/useCachedAssetUrl";

type CachedImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | null | undefined;
};

export default function CachedImage({ src, alt = "", ...rest }: CachedImageProps) {
  const resolvedSrc = useCachedAssetUrl(src);
  if (!resolvedSrc) return null;

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={resolvedSrc} alt={alt} {...rest} />;
}
