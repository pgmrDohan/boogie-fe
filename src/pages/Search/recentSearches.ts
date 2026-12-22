import {storage} from "@/utils";

// Same key and JSON string-array format as the RN app.
export const RECENT_SEARCHES_KEY = "recentSearches";

const MAX_RECENT_SEARCHES = 10;

export const parseRecentSearches = (raw: string | null): string[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

const read = () => parseRecentSearches(storage.get(RECENT_SEARCHES_KEY));

// Moves an existing query to the front instead of duplicating it.
export const saveRecentSearch = (query: string) => {
  const trimmed = query.trim();
  if (!trimmed) return;
  const next = [trimmed, ...read().filter((item) => item !== trimmed)].slice(
    0,
    MAX_RECENT_SEARCHES,
  );
  storage.setJSON(RECENT_SEARCHES_KEY, next);
};

export const removeRecentSearch = (index: number) => {
  storage.setJSON(
    RECENT_SEARCHES_KEY,
    read().filter((_, i) => i !== index),
  );
};

export const clearRecentSearches = () => storage.remove(RECENT_SEARCHES_KEY);
