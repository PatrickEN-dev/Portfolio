import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

type MaybeSavingData = { connection?: { saveData?: boolean } };

let paused = (globalThis.navigator as MaybeSavingData | undefined)?.connection?.saveData === true;

/** One choice for everything that moves in the page: the films, the scenes behind them and the 3D figures. */
export const isMotionPaused = () => paused;

export function setMotionPaused(value: boolean) {
  paused = value;
  for (const listener of listeners) listener();
}

export function onMotionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useMotionPaused = () => useSyncExternalStore(onMotionChange, isMotionPaused, () => false);
