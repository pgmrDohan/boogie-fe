const API_HOST = "boogieback.bond";
const LEGACY_HOSTS = new Set([
  "liferaryback.xyz",
  "www.liferaryback.xyz",
  `www.${API_HOST}`,
]);

// Older records store http URLs, an old API host, or paths relative to the API.
export const normalizeImageUrl = (url?: string | null) => {
  const trimmed = url?.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined")
    return undefined;

  // Local previews (picked files) are already usable as they are.
  if (/^(blob|data):/i.test(trimmed)) return trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed.replace(/^http:/i, "https:"));
      if (LEGACY_HOSTS.has(parsed.host)) parsed.host = API_HOST;
      return parsed.toString();
    } catch {
      // Malformed: treated as missing, so callers show their fallback.
      return undefined;
    }
  }

  const path = trimmed.replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
  return `https://${API_HOST}/${path}`;
};

type CoverLike = {image?: string; color?: string};

// Some covers saved by the RN app hold a device file path instead of an
// uploaded URL. Only trust values that look like a real remote path.
const isRemoteCoverPath = (value?: string) =>
  !!value && (/^https?:\/\//.test(value) || value.startsWith("/media/"));

/**
 * `image` is the flattened cover with the title baked in. `cover.image` /
 * `cover.color` are the title-less background, preferred wherever the title is
 * drawn as live text on top.
 */
export const resolvePureCoverBackground = ({
  image,
  cover,
}: {
  image?: string | null;
  cover?: CoverLike | null;
}): {imageUrl?: string; backgroundColor?: string} => {
  if (isRemoteCoverPath(cover?.image))
    return {imageUrl: normalizeImageUrl(cover?.image)};
  if (cover?.color) return {backgroundColor: cover.color};
  return {imageUrl: normalizeImageUrl(image)};
};

export const getEchoCoverImage = ({
  image,
  cover,
}: {
  image?: string | null;
  cover?: {image?: string; url?: string} | null;
}) => image || cover?.image || cover?.url || undefined;

// Preloads images the user is about to see (e.g. the next Flip cards).
export const preloadImages = (urls: (string | undefined)[]) => {
  for (const url of urls) {
    if (url) new Image().src = url;
  }
};
