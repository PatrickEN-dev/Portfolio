import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

let paused = false;

/** One choice for everything that moves in the page: the films of the projects and the filmed scenes. */
export function setMotionPaused(value: boolean) {
  paused = value;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useMotionPaused = () =>
  useSyncExternalStore(
    subscribe,
    () => paused,
    () => false,
  );
