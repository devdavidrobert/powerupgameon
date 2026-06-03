"use client";

import { usePopupAnalytics } from "../application/usePopupAnalytics";
import type { PopupType } from "../domain/popupAnalytics";

type TrackedPopupProps = {
  campaignSlug: string;
  popupType: PopupType;
  children: (trackClick: () => void) => React.ReactNode;
};

export default function TrackedPopup({
  campaignSlug,
  popupType,
  children,
}: TrackedPopupProps) {
  const { trackClick } = usePopupAnalytics(campaignSlug, popupType);
  return <>{children(trackClick)}</>;
}
