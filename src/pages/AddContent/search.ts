import type {DraftContent} from "@/utils";

type KakaoBookResponse = {
  documents?: {
    title?: string;
    authors?: string[];
    datetime?: string;
    thumbnail?: string;
    isbn?: string;
  }[];
};

type TmdbMovieResponse = {
  results?: {
    id: number;
    title?: string;
    release_date?: string;
    poster_path?: string | null;
  }[];
};

const stripHtml = (text: string) =>
  text
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

const getJSON = async <T>(url: string, authorization: string): Promise<T> => {
  const response = await fetch(url, {headers: {Authorization: authorization}});
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return (await response.json()) as T;
};

const searchBooks = async (query: string): Promise<DraftContent[]> => {
  const data = await getJSON<KakaoBookResponse>(
    `https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}&size=50`,
    `KakaoAK ${import.meta.env.VITE_KAKAO_REST_API_KEY ?? ""}`,
  );
  return (data.documents ?? []).map((doc) => ({
    type: "도서",
    title: stripHtml(doc.title ?? ""),
    author: (doc.authors ?? []).join(", "),
    year: doc.datetime?.slice(0, 4) ?? "",
    image: doc.thumbnail || undefined,
    isbn: (doc.isbn ?? "").split(" ").filter(Boolean).pop(),
  }));
};

const searchMovies = async (query: string): Promise<DraftContent[]> => {
  const data = await getJSON<TmdbMovieResponse>(
    `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&language=ko-KR&page=1`,
    `Bearer ${import.meta.env.VITE_TMDB_ACCESS_TOKEN ?? ""}`,
  );
  return (data.results ?? [])
    .slice(0, 50)
    .map((movie) => ({
      type: "영화",
      title: movie.title ?? "",
      author: "",
      year: movie.release_date?.slice(0, 4) ?? "",
      image: movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : undefined,
      tmdbId: String(movie.id),
    }));
};

// Books (Kakao) then movies (TMDB); either source may fail on its own.
export const searchContent = async (query: string): Promise<DraftContent[]> => {
  const [books, movies] = await Promise.allSettled([
    searchBooks(query),
    searchMovies(query),
  ]);
  return [
    ...(books.status === "fulfilled" ? books.value : []),
    ...(movies.status === "fulfilled" ? movies.value : []),
  ];
};
