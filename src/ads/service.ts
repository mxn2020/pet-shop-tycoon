import { nullAds, type Ads } from "./nullAds";

const provider: Ads = nullAds();

export const ads = {
  showMidgame(breakId: string): Promise<"shown" | "skipped"> {
    return provider.showMidgame(breakId);
  },
  canShowRewarded(placementId: string): boolean {
    return provider.canShowRewarded(placementId);
  },
  showRewarded(placementId: string): Promise<"rewarded" | "skipped" | "unavailable"> {
    return provider.showRewarded(placementId);
  },
};
