export type PopupType = "below_threshold" | "win" | "consolation";

export interface PopupImpressionResponse {
  impressionId: string;
  popupType: PopupType;
  displayedAt?: number;
}

export interface PopupTypeAnalytics {
  impressions: number;
  clicks: number;
  dismissals: number;
  clickThroughRate: number;
  dismissalRate: number;
}

export interface PopupAnalyticsSummary {
  below_threshold: PopupTypeAnalytics;
  win: PopupTypeAnalytics;
  consolation: PopupTypeAnalytics;
  totals: {
    impressions: number;
    clicks: number;
    dismissals: number;
    clickThroughRate: number;
  };
}
