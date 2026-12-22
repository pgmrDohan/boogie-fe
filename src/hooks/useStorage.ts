import {useSyncExternalStore} from "react";

import {storage} from "@/utils";

const getServerSnapshot = () => null;

// Reactive localStorage value. Returns null during prerender.
export const useStorage = (key: string) =>
  useSyncExternalStore(
    storage.subscribe,
    () => storage.get(key),
    getServerSnapshot,
  );
