import type {FlipText} from "@/api/feed";

// One text card of the Flip feed, with the ids the screen keys on.
export type FlipItem = FlipText & {
  type: "flip";
  textId: string;
  ownerId: string;
  // The `/text/flip` response the card came from.
  batchKey: string;
};

export type AdItem = {type: "ad"; adId: string};

export type FlipFeedItem = FlipItem | AdItem;

// An ad may follow every third card, with this chance.
const AD_INTERVAL = 3;
const AD_INSERT_PROBABILITY = 0.4;

export const toFlipItem = (item: FlipText, batchKey: string): FlipItem => ({
  ...item,
  // `/text/flip` reports the caller's shine state on `star`.
  isShine: item.isShine ?? item.star,
  textId: item.id ?? item._id ?? "",
  ownerId: item.owner?.id ?? item.owner?._id ?? "",
  batchKey,
  type: "flip",
});

// Later batches drop texts that are already in the feed.
export const mergeBatches = (batches: FlipItem[][]) => {
  const seen = new Set<string>();
  return batches.flatMap((batch) =>
    batch.filter((item) => {
      if (!item.textId) return true;
      if (seen.has(item.textId)) return false;
      seen.add(item.textId);
      return true;
    }),
  );
};

// A number in [0, 1) that stays the same for the same card, so the ads do not
// move around when the feed re-renders.
const getStableSlotSeed = (slotIndex: number, itemKey: string) => {
  const input = `${slotIndex}:${itemKey}`;
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 1000000;
  }
  return hash / 1000000;
};

export const insertAds = (flips: FlipItem[]): FlipFeedItem[] => {
  const result: FlipFeedItem[] = [];
  let adIndex = 1;

  flips.forEach((item, index) => {
    result.push(item);
    const isSlot = (index + 1) % AD_INTERVAL === 0;
    const isNotLast = index < flips.length - 1;
    const seed = getStableSlotSeed(index, item.textId || String(index));
    if (isSlot && isNotLast && seed < AD_INSERT_PROBABILITY) {
      result.push({type: "ad", adId: `${item.batchKey}-ad-${adIndex}`});
      adIndex += 1;
    }
  });

  return result;
};

export const getItemKey = (item: FlipFeedItem, index: number) =>
  item.type === "ad"
    ? item.adId
    : `${item.batchKey}:${item.textId || `missing-${index}`}`;
