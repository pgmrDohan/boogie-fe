import {http, uploadWithFieldFallback} from "@/api/client";

export interface ScrapItem {
  exposure: number;
  title: string;
  image: string;
  text: string;
  star: boolean;
  generatedDate: string;
  commentCount: number;
}

export interface Scrapbook {
  id: string;
  name: string;
  description?: string;
  coverType: number;
  coverImage?: string;
  textCount: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScrapbookCover {
  coverType: number;
  coverImage?: string;
  topTextCovers: string[];
}

export interface ReorderScrapbookPayload {
  id: string;
  nextId?: string | null;
  prevId?: string | null;
}

export type CreateScrapbookRequest = {
  name: string;
  description?: string;
  coverType: number;
  coverImage?: string;
  isPublic: boolean;
};

export type UpdateScrapbookRequest = {
  id: string;
  name?: string;
  description?: string;
  coverType?: number;
  coverImage?: string;
  isPublic?: boolean;
};

export type ScrapbookTextRequest = {scrapbookId: string; textId: string};

export type PostScrapbookCoverRequest = {id: string; file: Blob};

export const getUserScraps = () => http.get<ScrapItem[]>("/user/scraps");

// undefined 필드는 JSON 직렬화에서 빠지므로 RN의 조건부 body 구성과 같다.
export const createScrapbook = (scrapbook: CreateScrapbookRequest) =>
  http.post<Scrapbook>("/scrapbook", scrapbook);

export const getUserScrapbooks = () => http.get<Scrapbook[]>("/scrapbook");

export const getScrapbookById = (id: string) =>
  http.get<Scrapbook>(`/scrapbook/${id}`);

export const getScrapbookCover = (id: string) =>
  http.get<ScrapbookCover>(`/scrapbook/${id}/cover`);

// 전달된 필드만 수정한다 (undefined 필드는 body에서 빠진다).
export const updateScrapbook = ({id, ...scrapbook}: UpdateScrapbookRequest) =>
  http.patch<Scrapbook>(`/scrapbook/${id}`, scrapbook);

export const deleteScrapbook = async (id: string) => {
  await http.delete<unknown>(`/scrapbook/${id}`);
};

export const addTextToScrapbook = ({
  scrapbookId,
  textId,
}: ScrapbookTextRequest) =>
  http.post<Scrapbook>(`/scrapbook/${scrapbookId}/texts`, {textId});

export const removeTextFromScrapbook = ({
  scrapbookId,
  textId,
}: ScrapbookTextRequest) =>
  http.delete<Scrapbook>(`/scrapbook/${scrapbookId}/texts/${textId}`);

export const postScrapbookCover = ({id, file}: PostScrapbookCoverRequest) =>
  uploadWithFieldFallback<unknown>(`/scrapbook/${id}/cover`, file);

export const reorderScrapbook = ({
  id,
  prevId,
  nextId,
}: ReorderScrapbookPayload) =>
  http.patch<Scrapbook>(`/scrapbook/${id}/reorder`, {
    prevId: prevId ?? null,
    nextId: nextId ?? null,
  });
