// Third-party lookups for what a text is attached to (a place, a book or a
// movie). Plain fetch, not `http`: these are not Boogie API calls.

export type AttachedPlace = {name: string; address: string};

export type AttachedContent = {
  type: "도서" | "영화";
  title: string;
  author: string;
  year: string;
  image?: string;
};

const getJson = async <T>(url: URL, headers: Record<string, string>) => {
  const response = await fetch(url, {headers});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
};

const stripHtml = (value: string) =>
  value
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

type GooglePlace = {displayName?: {text?: string}; formattedAddress?: string};

// Places API (New); the legacy details endpoint does not allow CORS.
export const fetchPlace = async (
  placeId: string,
): Promise<AttachedPlace | null> => {
  const url = new URL(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
  );
  url.searchParams.set("languageCode", "ko");
  const place = await getJson<GooglePlace>(url, {
    "X-Goog-Api-Key": import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? "",
    "X-Goog-FieldMask": "displayName,formattedAddress",
  });
  const name = place.displayName?.text;
  return name ? {name, address: place.formattedAddress ?? ""} : null;
};

type KakaoBookSearch = {
  documents?: {
    title?: string;
    authors?: string[];
    datetime?: string;
    thumbnail?: string;
  }[];
};

export const fetchBook = async (
  isbn: string,
): Promise<AttachedContent | null> => {
  const url = new URL("https://dapi.kakao.com/v3/search/book");
  url.searchParams.set("query", isbn);
  url.searchParams.set("target", "isbn");
  url.searchParams.set("size", "1");
  const {documents} = await getJson<KakaoBookSearch>(url, {
    Authorization: `KakaoAK ${import.meta.env.VITE_KAKAO_REST_API_KEY ?? ""}`,
  });
  const book = documents?.[0];
  if (!book) return null;
  return {
    type: "도서",
    title: stripHtml(book.title ?? ""),
    author: (book.authors ?? []).join(", "),
    year: book.datetime?.slice(0, 4) ?? "",
    image: book.thumbnail || undefined,
  };
};

type TmdbMovie = {
  id?: number;
  title?: string;
  release_date?: string;
  poster_path?: string | null;
};

export const fetchMovie = async (
  tmdbId: string,
): Promise<AttachedContent | null> => {
  const url = new URL(
    `https://api.themoviedb.org/3/movie/${encodeURIComponent(tmdbId)}`,
  );
  url.searchParams.set("language", "ko-KR");
  const movie = await getJson<TmdbMovie>(url, {
    Authorization: `Bearer ${import.meta.env.VITE_TMDB_ACCESS_TOKEN ?? ""}`,
  });
  if (!movie.id) return null;
  return {
    type: "영화",
    title: movie.title ?? "",
    author: "",
    year: movie.release_date?.slice(0, 4) ?? "",
    image: movie.poster_path
      ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
      : undefined,
  };
};
