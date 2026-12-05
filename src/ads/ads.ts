import { CFG } from "../core/config";
import { EventBus } from "../core/events";

export type MidgameResult = "shown" | "skipped";
export type RewardedResult = "rewarded" | "skipped" | "unavailable";

/** The two providers share this interface (the names are a contract). The ONLY module in the game that may talk to an ad SDK is this folder. */
export interface AdsProvider {
  showMidgame(breakId: string): Promise<MidgameResult>;
  canShowRewarded(placementId: string): boolean;
  showRewarded(placementId: string): Promise<RewardedResult>;
}

/** Used while ads are off (Basic Launch): every break is skipped at once and no rewarded offer is ever available. */
export class NullAdsProvider implements AdsProvider {
  showMidgame(): Promise<MidgameResult> { return Promise.resolve("skipped"); }
  canShowRewarded(): boolean { return false; }
  showRewarded(): Promise<RewardedResult> { return Promise.resolve("unavailable"); }
}

export type AdEvents = { "ad:start": { kind: "midgame" | "rewarded"; id: string }; "ad:end": { kind: "midgame" | "rewarded"; id: string } };

/**
 * What the game calls. It adds the caps from config/ads.json (own caps, stricter than any portal's), a safety timeout so a break can never hang, and the ad:start / ad:end events the game uses
 * to pause the sim, mute the sound and block input (and to undo all three on end or on error).
 */
export class AdsService {
  readonly events = new EventBus<AdEvents>();
  private lastBreak = new Map<string, number>();
  private runsSince = new Map<string, number>();
  private lastRewarded = new Map<string, number>();
  constructor(private provider: AdsProvider) {}

  /** Call at a natural break only. `runSeconds` is the length of the run that just ended. Always resolves. */
  async showMidgame(breakId: string, runSeconds: number): Promise<MidgameResult> {
    const b = CFG.ads.breaks.find((x) => x.id === breakId);
    if (!b) return "skipped";
    const runs = (this.runsSince.get(breakId) ?? 0) + 1;
    this.runsSince.set(breakId, runs);
    const now = performance.now() / 1000;
    const due = runs >= b.everyRuns && now - (this.lastBreak.get(breakId) ?? -1e9) >= b.minIntervalSec && runSeconds >= b.minRunSec;
    if (!due) return "skipped";
    const res = await this.guarded("midgame", breakId, () => this.provider.showMidgame(breakId), "skipped");
    if (res === "shown") { this.lastBreak.set(breakId, now); this.runsSince.set(breakId, 0); }
    return res;
  }

  canShowRewarded(placementId: string): boolean {
    const p = CFG.ads.rewarded.find((x) => x.id === placementId);
    if (!p) return false;
    const since = performance.now() / 1000 - (this.lastRewarded.get(placementId) ?? -1e9);
    return since >= p.cooldownSec && this.provider.canShowRewarded(placementId);
  }

  async showRewarded(placementId: string): Promise<RewardedResult> {
    if (!this.canShowRewarded(placementId)) return "unavailable";
    const res = await this.guarded("rewarded", placementId, () => this.provider.showRewarded(placementId), "skipped" as RewardedResult);
    if (res === "rewarded") this.lastRewarded.set(placementId, performance.now() / 1000);
    return res;
  }

  /** Run a provider call with the events around it and a timeout; an error or a timeout gives `fallback`. */
  private async guarded<T>(kind: "midgame" | "rewarded", id: string, call: () => Promise<T>, fallback: T): Promise<T> {
    this.events.emit("ad:start", { kind, id });
    try {
      return await Promise.race([call(), new Promise<T>((res) => setTimeout(() => res(fallback), CFG.ads.safetyTimeoutSec * 1000))]);
    } catch { return fallback; } finally { this.events.emit("ad:end", { kind, id }); }
  }
}

/** The provider for this build: the real one only when ADS_ENABLED is set (Phase 3); the Null one otherwise. */
export function createAds(): AdsService {
  return new AdsService(new NullAdsProvider());
}
export const ADS_ON = __ADS_ENABLED__;
