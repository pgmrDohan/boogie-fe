// localStorage with change notifications, so React can subscribe through
// useSyncExternalStore. The "storage" event only fires in *other* tabs, so
// same-tab writes dispatch a custom event as well.
const CHANGE_EVENT = "boogie:storage";

const isBrowser = () => typeof window !== "undefined";

export const storage = {
  get(key: string): string | null {
    if (!isBrowser()) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  set(key: string, value: string) {
    if (!isBrowser()) return;
    localStorage.setItem(key, value);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {detail: key}));
  },

  remove(key: string) {
    if (!isBrowser()) return;
    localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {detail: key}));
  },

  getJSON<T>(key: string, fallback: T): T {
    const raw = storage.get(key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  setJSON(key: string, value: unknown) {
    storage.set(key, JSON.stringify(value));
  },

  subscribe(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(CHANGE_EVENT, onChange);
    };
  },
};
