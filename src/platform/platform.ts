/** What the game needs from the page or portal it runs in. Platform-specific code lives only in this folder (and src/ads), behind this interface. */
export interface PlatformAdapter {
  readonly name: string;
  /** Called once at startup. */
  init(): Promise<void>;
  /** A run started / ended (portals use these for their gameplay signals; nothing to do locally). */
  gameplayStart(): void;
  gameplayStop(): void;
}

class LocalPlatform implements PlatformAdapter {
  readonly name = "local";
  init(): Promise<void> { return Promise.resolve(); }
  gameplayStart(): void { /* nothing to tell */ }
  gameplayStop(): void { /* nothing to tell */ }
}

/** The adapter for this build. CrazyGames, GameDistribution and itch.io adapters come later; until then every build runs the local one. */
export function createPlatform(): PlatformAdapter {
  return new LocalPlatform();
}
