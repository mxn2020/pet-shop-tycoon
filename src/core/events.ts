/** A tiny typed event bus. Used by the ads service ("ad:start" / "ad:end") and the game to tell each other things without importing each other. */
type Handler<T> = (payload: T) => void;

export class EventBus<E extends Record<string, unknown>> {
  private map = new Map<keyof E, Set<Handler<never>>>();
  on<K extends keyof E>(name: K, fn: Handler<E[K]>): () => void {
    let set = this.map.get(name);
    if (!set) { set = new Set(); this.map.set(name, set); }
    set.add(fn as Handler<never>);
    return () => { set!.delete(fn as Handler<never>); };
  }
  emit<K extends keyof E>(name: K, payload: E[K]): void {
    this.map.get(name)?.forEach((fn) => (fn as Handler<E[K]>)(payload));
  }
}

/** One switch for "something modal is happening" (an ad, the pause menu, a hidden tab): while any holder holds it the simulation, audio and input are off. */
export class PauseSwitch {
  private holders = new Set<string>();
  private listeners: Array<(paused: boolean) => void> = [];
  get paused(): boolean { return this.holders.size > 0; }
  hold(who: string): void { const was = this.paused; this.holders.add(who); if (!was) this.listeners.forEach((f) => f(true)); }
  release(who: string): void { const was = this.paused; this.holders.delete(who); if (was && !this.paused) this.listeners.forEach((f) => f(false)); }
  has(who: string): boolean { return this.holders.has(who); }
  onChange(fn: (paused: boolean) => void): void { this.listeners.push(fn); }
}
