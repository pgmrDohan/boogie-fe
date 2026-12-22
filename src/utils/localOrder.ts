import {storage} from "./storage";

// A user-defined display order kept on the device (collections, scrapbooks).
export const createLocalOrder = (key: string) => {
  const getIds = () => {
    const ids = storage.getJSON<unknown>(key, []);
    return Array.isArray(ids)
      ? ids.filter((id): id is string => typeof id === "string")
      : [];
  };

  const setIds = (ids: string[]) => storage.setJSON(key, ids);

  // Items without a saved position go last, keeping their original order.
  const sort = <T extends {id: string}>(items: T[]) => {
    const order = new Map(getIds().map((id, index) => [id, index]));
    if (order.size === 0) return items;
    return [...items].sort(
      (a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity),
    );
  };

  return {getIds, setIds, sort};
};

export const collectionOrder = createLocalOrder("collectionOrderIds");
export const scrapbookOrder = createLocalOrder("scrapbookOrderIds");
