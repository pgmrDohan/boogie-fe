import {session} from "./session";
import {storage} from "./storage";

// Users and texts the signed-in account blocked or reported. They are filtered
// locally right away so the UI does not wait for the next server refresh.
type HiddenContent = {users: string[]; texts: string[]};

const EMPTY: HiddenContent = {users: [], texts: []};

export const moderationKey = () =>
  `moderation:${session.getUserId() ?? "guest"}`;

export const readHiddenContent = (raw: string | null): HiddenContent => {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as Partial<HiddenContent>;
    return {users: parsed.users ?? [], texts: parsed.texts ?? []};
  } catch {
    return EMPTY;
  }
};

export const setContentHidden = (
  kind: keyof HiddenContent,
  id: string,
  hidden = true,
) => {
  const state = readHiddenContent(storage.get(moderationKey()));
  const ids = new Set(state[kind]);
  if (hidden) ids.add(id);
  else ids.delete(id);
  storage.setJSON(moderationKey(), {...state, [kind]: [...ids]});
};

export const isVisibleIn = (
  state: HiddenContent,
  textId?: string,
  ownerId?: string,
) =>
  !state.texts.includes(textId ?? "") && !state.users.includes(ownerId ?? "");
