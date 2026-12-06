import { useSyncExternalStore } from "react";

// Which payday list the dashboard is showing. Kept on the device so the choice
// survives a reload without a round trip.
const KEY = "payday.activeList";
let cached;
const listeners = new Set();

function read() {
  if (typeof window === "undefined") return null;
  if (cached !== undefined) return cached;
  try {
    cached = window.localStorage.getItem(KEY) || null;
  } catch {
    cached = null;
  }
  return cached;
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setActiveListId(id) {
  cached = id || null;
  try {
    if (cached) window.localStorage.setItem(KEY, cached);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode: the choice just won't stick between visits.
  }
  listeners.forEach((fn) => fn());
}

export function useActiveListId() {
  return useSyncExternalStore(subscribe, read, () => null);
}