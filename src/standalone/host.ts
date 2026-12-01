// The game's own host for the standalone builds (the APK and GitHub Pages), used in place of
// the studio contract file by `npm run build:standalone` (see vite.config.ts). It starts the
// game the same way, with no studio layer, no shell bridge and no analytics. Saves stay in
// localStorage, under the same keys as the studio build, so progress carries over.

type Events = {
  levelStart: [{ index: number; difficulty?: string; levelId?: string }];
  win: [];
  lose: [{ canRevive: boolean }];
};

interface Game {
  getLevelCount(): number;
  startLevel(index: number): void;
  on<K extends keyof Events>(event: K, fn: (...args: Events[K]) => void): () => void;
}

/** A small typed emitter for the game's three events. */
export function createFalconEvents(): {
  on: Game['on'];
  emit<K extends keyof Events>(event: K, ...args: Events[K]): void;
} {
  const listeners = new Map<string, Set<(...args: never[]) => void>>();
  return {
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as (...args: never[]) => void);
      return () => set!.delete(fn as (...args: never[]) => void);
    },
    emit(event, ...args) {
      for (const fn of [...(listeners.get(event) ?? [])]) (fn as (...a: unknown[]) => void)(...args);
    },
  };
}

const LEVEL_KEY = 'dev_level';

/** Start the game: the level from ?level=N, else the saved one, else the first. */
export function registerFalconGame(game: Game): void {
  const fromQuery = Number(new URLSearchParams(location.search).get('level'));
  let saved = 0;
  try { saved = Number(localStorage.getItem(LEVEL_KEY)); } catch { /* storage blocked */ }
  const first = Number.isFinite(fromQuery) && fromQuery > 0 ? fromQuery - 1 : Number.isFinite(saved) ? saved : 0;
  game.on('levelStart', ({ index }) => {
    try { localStorage.setItem(LEVEL_KEY, String(index)); } catch { /* storage blocked */ }
  });
  game.startLevel(Math.max(0, Math.min(game.getLevelCount() - 1, first)));
}
