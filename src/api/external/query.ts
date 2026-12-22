import {useQuery} from "@tanstack/react-query";

import {fetchBook, fetchMovie, fetchPlace} from "./api";

// A failed lookup just hides the attachment, so there is no retry. Pass
// `enabled: false` to defer the lookup (Flip only loads nearby cards).
export const useAttachedPlaceQuery = (
  placeId?: string | null,
  {enabled = true} = {},
) =>
  useQuery({
    queryKey: ["external", "place", placeId],
    queryFn: () => fetchPlace(placeId ?? ""),
    enabled: enabled && !!placeId,
    staleTime: Infinity,
    retry: false,
  });

// A book (isbn) wins over a movie (tmdbId), as in the app.
export const useAttachedContentQuery = (
  {isbn, tmdbId}: {isbn?: string | null; tmdbId?: string | null},
  {enabled = true} = {},
) =>
  useQuery({
    queryKey: ["external", "content", isbn ?? null, tmdbId ?? null],
    queryFn: () => (isbn ? fetchBook(isbn) : fetchMovie(tmdbId ?? "")),
    enabled: enabled && !!(isbn || tmdbId),
    staleTime: Infinity,
    retry: false,
  });
