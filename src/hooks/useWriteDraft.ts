import {useSyncExternalStore} from "react";

import {
  EMPTY_DRAFT,
  getDraft,
  resetDraft,
  subscribeDraft,
  updateDraft,
} from "@/utils";

const getServerSnapshot = () => EMPTY_DRAFT;

// The write flow's shared draft (see utils/writeDraft), as
// [draft, update, reset].
export const useWriteDraft = () => {
  const draft = useSyncExternalStore(
    subscribeDraft,
    getDraft,
    getServerSnapshot,
  );
  return [draft, updateDraft, resetDraft] as const;
};
