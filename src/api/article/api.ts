import {http} from "@/api/client";

// /text/search
export interface TextSearchItem {
  id: string;
  exposure: number;
  title: string;
  image?: string;
  text: string;
  star: boolean;
  generatedDate: string;
  commentCount: number;
  shine?: number;
  scrap?: number;
  label?: string;
  cover?: string | {url?: string; backgroundColor?: string};
  owner?: {
    id: string;
    _id?: string;
    username: string;
    profileImage?: string;
    fellowerCount?: number;
    fellowingCount?: number;
  };
}

export interface TextSearchPagination {
  total: number;
  page: number;
  limit: number;
  lastPage: number;
}

export interface TextSearchResponse {
  data: TextSearchItem[];
  pagination: TextSearchPagination;
}

export interface TextSearchParams {
  q?: string;
  label?: string;
  authorId?: string;
  from?: string;
  scrapbookId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: "latest" | "popularity" | "oldest";
  page?: number;
  limit?: number;
}

// /text/feed
export interface FeedOwner {
  id: string;
  username: string;
  profileImage: string;
  description: string;
  fellowerCount: number;
  fellowingCount: number;
  numOfChars: number;
  writtenTextCount: number;
}

export interface FeedItem {
  id: string;
  exposure: number;
  title: string;
  text: string;
  owner: FeedOwner;
  star: boolean;
  label: string;
  rankingScore: number;
  image: string;
  generatedDate: string;
  viewCount: number;
  commentCount: number;
  shine: number;
  scrap: number;
}

export type ArticleCover = {
  "image"?: string;
  "x_pos": "LEFT" | "MIDDLE" | "RIGHT";
  "y_pos": "UP" | "MIDDLE" | "DOWN";
  "color": string;
  "filter": string;
  "text-family": string;
};

// /text/:id
export interface TextDetailPage {
  id?: string;
  exposure: number;
  title: string;
  label?: string;
  image?: string;
  html: string;
  text: string;
  scrap: number;
  commentCount?: number;
  selectedList?: string | null;
  generatedDate: string;
  writingContent?: Record<string, unknown>;
  cover?: ArticleCover;
  from?: string | null;
  googlePlaceId?: string | null;
  tmdbId?: string | null;
  isbn?: string | null;
  allowComment: boolean;
  allowSearch: boolean;
  shine: number;
  isShine?: boolean;
  owner: string;
  thanksTo: string[];
}

export interface TextDetailProfile {
  username: string;
  profileImage?: string;
  fellow: boolean;
}

export interface TextDetailResponse {
  Page: TextDetailPage;
  owner: boolean;
  profile?: TextDetailProfile;
}

export interface ShineTextResponse {
  id?: string;
  shine?: number;
}

export interface DeleteTextResponse {
  success?: boolean;
  message?: string;
}

export type PostArticleRequest = {
  title: string;
  exposure: number;
  allowComment: boolean;
  allowSearch: boolean;
  selectedList: string;
  html: string;
  writingContent?: Record<string, unknown>;
  text: string;
  image?: string;
  fromArticleId?: string;
  googlePlaceId?: string;
  tmdbId?: string;
  isbn?: string;
  cover?: ArticleCover;
};

export type UpdateArticleRequest = Omit<
  PostArticleRequest,
  "fromArticleId" | "writingContent"
> & {id: string};

export const searchTexts = (params: TextSearchParams) =>
  http.get<TextSearchResponse>("/text/search", {params: {...params}});

// Every page of a search, for lists that need the whole set (all scrapped
// texts across scrapbooks).
export const searchAllTexts = async (
  params: Omit<TextSearchParams, "page">,
) => {
  const items: TextSearchItem[] = [];
  for (let page = 1; ; page += 1) {
    const {data, pagination} = await searchTexts({...params, page});
    items.push(...data);
    if (data.length === 0 || page >= (pagination?.lastPage ?? page)) break;
  }
  return items;
};

export const getTextFeed = () => http.get<FeedItem[]>("/text/feed");

export const getTextById = (id: string) =>
  http.get<TextDetailResponse>(`/text/${id}`);

export const postTextShine = (id: string) =>
  http.post<ShineTextResponse>(`/text/${id}/shine`);

export const deleteTextShine = (id: string) =>
  http.delete<ShineTextResponse>(`/text/${id}/shine`);

export const deleteText = (id: string) =>
  http.delete<DeleteTextResponse>(`/text/${id}`);

// Uploads an image used in an article (cover or inline) and returns its URL.
export const postTextImage = (file: Blob) => {
  const form = new FormData();
  form.append("image", file);
  return http.post<string>("/text/image", form);
};

export const postArticle = ({fromArticleId, ...article}: PostArticleRequest) =>
  http.post<unknown>("/text", {...article, from: fromArticleId});

export const updateArticle = ({id, ...article}: UpdateArticleRequest) =>
  http.patch<unknown>(`/text/${id}`, article);
