import {session} from "@/utils";

import {useStorage} from "./useStorage";

// Signed-in state is derived from the stored token; there is no separate flag
// to keep in sync.
export const useSession = () => {
  const accessToken = useStorage(session.keys.accessToken);
  const userId = useStorage(session.keys.userId);
  return {isSignedIn: !!accessToken, userId};
};
