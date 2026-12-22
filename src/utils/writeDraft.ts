import {type Location, type NavigateFunction} from "react-router";

import type {ArticleCover} from "@/api/article";
import {storage} from "./storage";

// ---------------------------------------------------------------------------
// Write flow draft
//
// The whole write flow (/write, /write/catalog, /write/location,
// /write/content, /write/cover) shares this one draft instead of passing
// objects between screens. It lives in sessionStorage so it survives the page
// changes of the flow and a reload, and is reset after a successful publish.
// ---------------------------------------------------------------------------

export type DraftLocation = {
  name: string;
  address: string;
  googlePlaceId?: string;
};

export type DraftContent = {
  type: "도서" | "영화";
  title: string;
  author: string;
  year: string;
  image?: string;
  isbn?: string;
  tmdbId?: string;
};

export type DraftGg = {
  id: string;
  theme: number;
  title: string;
  description: string;
};

// Saved values of the cover filter (RN's FILTER_MAP values).
export type CoverFilter = "none" | "light" | "blur" | "blackwhite";

export type DraftCover = {
  type: "color" | "image";
  // Only remote (already uploaded) images; a freshly picked file stays on the
  // cover page until publish.
  image?: string;
  color: string;
  xPos: ArticleCover["x_pos"];
  yPos: ArticleCover["y_pos"];
  filter: CoverFilter;
  fontFamily: string;
  // Preview only; RN never saved the title color either.
  titleColor: string | null;
};

// Reference ids of the article being edited, used when the user did not pick
// a new location/content (same fallback RN used).
export type DraftEditRefs = {
  googlePlaceId?: string;
  isbn?: string;
  tmdbId?: string;
};

export type WriteDraft = {
  // history entry (location.key) of the /write page this draft belongs to.
  entryKey: string | null;
  title: string;
  html: string;
  text: string;
  exposure: number;
  allowComment: boolean;
  allowSearch: boolean;
  catalogId: string | null;
  location: DraftLocation | null;
  content: DraftContent | null;
  gg: DraftGg | null;
  cover: DraftCover | null;
  fromArticleId: string | null;
  editArticleId: string | null;
  // Set once the edited article has been loaded into the draft.
  editRefs: DraftEditRefs | null;
};

export const EMPTY_DRAFT: WriteDraft = {
  entryKey: null,
  title: "",
  html: "",
  text: "",
  exposure: 3,
  allowComment: true,
  allowSearch: true,
  catalogId: null,
  location: null,
  content: null,
  gg: null,
  cover: null,
  fromArticleId: null,
  editArticleId: null,
  editRefs: null,
};

const DRAFT_KEY = "boogie:write-draft";
const listeners = new Set<() => void>();
let current: WriteDraft | null = null;

const load = (): WriteDraft => {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw
      ? {...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<WriteDraft>)}
      : EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
};

export const getDraft = (): WriteDraft => {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  current ??= load();
  return current;
};

const commit = (next: WriteDraft) => {
  current = next;
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    // Storage full or unavailable: the in-memory draft still works.
  }
  for (const listener of listeners) listener();
};

export type DraftPatch =
  Partial<WriteDraft> | ((draft: WriteDraft) => Partial<WriteDraft>);

export const updateDraft = (patch: DraftPatch) => {
  const draft = getDraft();
  commit({...draft, ...(typeof patch === "function" ? patch(draft) : patch)});
};

export const resetDraft = (initial: Partial<WriteDraft> = {}) =>
  commit({...EMPTY_DRAFT, ...initial});

export const subscribeDraft = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

// Sub-pages of the flow return to /write. A page opened directly (no in-app
// history entry before it) goes to /write instead of leaving the app.
export const backToWrite = (navigate: NavigateFunction, location: Location) => {
  if (location.key !== "default") navigate(-1);
  else navigate("/write", {replace: true});
};

// After publishing, leaves the flow the way RN closed the write stack: back to
// the page that opened /write (two entries behind /write/cover).
export const leaveWriteFlow = (navigate: NavigateFunction) => {
  const index = (window.history.state as {idx?: number} | null)?.idx ?? 0;
  if (index >= 2) navigate(-2);
  else navigate("/home", {replace: true});
};

const COVER_FILTERS: readonly CoverFilter[] = [
  "none",
  "light",
  "blur",
  "blackwhite",
];
const X_POSITIONS: readonly ArticleCover["x_pos"][] = [
  "LEFT",
  "MIDDLE",
  "RIGHT",
];
const Y_POSITIONS: readonly ArticleCover["y_pos"][] = ["UP", "MIDDLE", "DOWN"];

// RN's REVERSE_FILTER_MAP / REVERSE_*_POS_MAP with the same fallbacks.
export const coverFromArticle = (cover: ArticleCover): DraftCover => ({
  type: cover.image ? "image" : "color",
  image: cover.image || undefined,
  color: cover.color,
  xPos: X_POSITIONS.find((value) => value === cover.x_pos) ?? "MIDDLE",
  yPos: Y_POSITIONS.find((value) => value === cover.y_pos) ?? "DOWN",
  filter: COVER_FILTERS.find((value) => value === cover.filter) ?? "none",
  fontFamily: cover["text-family"],
  titleColor: null,
});

export const firstImageSrc = (html: string) =>
  html.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i)?.[1];

// ---------------------------------------------------------------------------
// Temp-saved articles (RN utils/articleDraftStorage): same localStorage key
// and shape as the app used.
// ---------------------------------------------------------------------------

export const TEMP_SAVED_ARTICLE_STORAGE_KEY = "tempSavedArticles";

export interface TempSavedArticle {
  id: string;
  title: string;
  html: string;
  text: string;
  savedAt: string;
}

const isTempSavedArticle = (item: unknown): item is TempSavedArticle => {
  if (!item || typeof item !== "object") return false;
  const draft = item as Record<string, unknown>;
  return (
    typeof draft.id === "string" &&
    typeof draft.title === "string" &&
    typeof draft.savedAt === "string" &&
    typeof draft.html === "string" &&
    typeof draft.text === "string"
  );
};

export const parseTempSavedArticles = (
  value: string | null,
): TempSavedArticle[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isTempSavedArticle)
      .map(({id, title, html, text, savedAt}) => ({
        id,
        title,
        html,
        text,
        savedAt,
      }));
  } catch {
    return [];
  }
};

export const getTempSavedArticles = () =>
  parseTempSavedArticles(storage.get(TEMP_SAVED_ARTICLE_STORAGE_KEY));

export const saveTempSavedArticle = (params: {
  title: string;
  html: string;
  text: string;
}) => {
  const title = params.title.trim();
  const html = params.html.trim();
  const text = params.text.trim();

  if (!title && !text) return null;

  const nextDraft: TempSavedArticle = {
    id: Date.now().toString(),
    title: title || "제목 없음",
    html,
    text,
    savedAt: new Date().toISOString(),
  };

  storage.setJSON(TEMP_SAVED_ARTICLE_STORAGE_KEY, [
    nextDraft,
    ...getTempSavedArticles(),
  ]);
  return nextDraft;
};

// The part of the draft a temp-saved article restores (RN restored title and
// html; the untitled placeholder becomes an empty title again).
export const tempSavedToDraft = (
  saved: TempSavedArticle,
): Partial<WriteDraft> => ({
  title: saved.title === "제목 없음" ? "" : saved.title,
  html: saved.html,
  text: saved.text,
});
