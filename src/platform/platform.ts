import shell from "@geenius/shell";

/** What the game needs from the page or portal it runs in: the one place that talks to @geenius/shell (hub or CrazyGames build). */
export interface PlatformAdapter {
  readonly name: string;
  /** Called once at startup. */
  init(): Promise<void>;
  /** A run started / ended: tells the portal. */
  gameplayStart(): void;
  gameplayStop(): void;
  /** The tab was hidden or the hub / portal paused us (true), or play may continue (false). */
  onPause(cb: (paused: boolean) => void): void;
}

class ShellPlatform implements PlatformAdapter {
  readonly name = "shell";
  init(): Promise<void> { shell.init({ gameId: "petshop", version: "0.1.0" }); requestAnimationFrame(() => shell.loading.done()); return Promise.resolve(); }
  gameplayStart(): void { shell.gameplay.start(); }
  gameplayStop(): void { shell.gameplay.stop(); }
  onPause(cb: (paused: boolean) => void): void { shell.onPause(() => cb(true)); shell.onResume(() => cb(false)); }
}

export function createPlatform(): PlatformAdapter {
  return new ShellPlatform();
}
