import {useBlocksQuery} from "@/api/user";
import {isVisibleIn, moderationKey, readHiddenContent} from "@/utils";

import {useStorage} from "./useStorage";

// Returns a filter that hides blocked users and reported texts. The local list
// applies right away (before the server refreshes); the server's block list
// adds blocks made on other devices. Re-renders when either changes.
export const useContentVisibility = () => {
  const hidden = readHiddenContent(useStorage(moderationKey()));
  const {data: blocked} = useBlocksQuery();
  const blockedIds = new Set(blocked?.map((user) => user.id));
  return (textId?: string, ownerId?: string) =>
    isVisibleIn(hidden, textId, ownerId) && !blockedIds.has(ownerId ?? "");
};
