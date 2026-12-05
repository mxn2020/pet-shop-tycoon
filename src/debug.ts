import type { Game } from "./game";
import type { SaveService } from "./save/save";
import type { World } from "./sim/world";

/** What `window.game` offers when the page is opened with `?debug`: the live world (state and commands) and the save, so a walk can drive and check the game. Never present otherwise. */
export interface DebugApi { readonly world: World; readonly game: Game; readonly save: SaveService }

export function exposeDebug(api: DebugApi): void {
  if (new URLSearchParams(location.search).has("debug")) (window as unknown as { game: DebugApi }).game = api;
}
