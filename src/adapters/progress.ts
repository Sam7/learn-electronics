import { isProgress, parseProgress } from '../domain/learning';
import type { Progress } from '../domain/learning';
const key = 'electronics-steps-progress-v1';
export function loadProgress(storage: Storage): Progress { try { return parseProgress(storage.getItem(key)); } catch { return { schemaVersion: 1, completed: [] }; } }
export function saveProgress(storage: Storage, progress: Progress): boolean {
  try {
    const raw = storage.getItem(key);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (!isProgress(parsed)) return false;
    }
    storage.setItem(key, JSON.stringify(progress)); return true;
  } catch { return false; }
}
/** Access to the browser storage getter can itself be denied. */
export function browserProgress(browser: { readonly localStorage: Storage }) {
  return {
    load: (): Progress => { try { return loadProgress(browser.localStorage); } catch { return {schemaVersion:1, completed:[]}; } },
    save: (progress: Progress): boolean => { try { return saveProgress(browser.localStorage, progress); } catch { return false; } },
  };
}
