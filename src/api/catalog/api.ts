import {http, uploadWithFieldFallback} from "@/api/client";
import type {TextSearchItem} from "@/api/article";

export interface Catalog {
  _id?: string;
  title?: string;
  owner?: string;
  relatedTexts?: string[];
  id?: string;
  name?: string;
  description?: string;
  textCount?: number;
  coverType?: number;
  coverImage?: string | null;
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
  texts?: TextSearchItem[];
}

export interface CatalogCover {
  coverType: number;
  coverImage?: string | null;
  topTextCovers: string[];
}

export interface ReorderCatalogPayload {
  id: string;
  nextId?: string | null;
  prevId?: string | null;
}

export interface AddTextToCatalogPayload {
  catalogId: string;
  textId: string;
}

export interface RemoveTextFromCatalogPayload {
  catalogId: string;
  textId: string;
}

export type CreateCatalogRequest = {
  name: string;
  description?: string;
  coverType: number;
  coverImage?: string | null;
  isPublic: boolean;
};

export type UpdateCatalogRequest = {
  id: string;
  name?: string;
  description?: string;
  coverType?: number;
  coverImage?: string | null;
  isPublic?: boolean;
};

export type PostCatalogCoverRequest = {id: string; file: Blob};

export const createCatalog = (catalog: CreateCatalogRequest) =>
  http.post<Catalog>("/catalog", catalog);

// authorId가 있으면 해당 유저의 카탈로그, 없으면 내 카탈로그
export const getCatalogs = ({authorId}: {authorId?: string} = {}) =>
  http.get<Catalog[]>(authorId ? `/user/${authorId}/catalog` : "/catalog");

export const getCatalogById = (id: string) =>
  http.get<Catalog>(`/catalog/${id}`);

export const getCatalogCover = (id: string) =>
  http.get<CatalogCover>(`/catalog/${id}/cover`);

export const getCatalogsContainingText = (textId: string) =>
  http.get<Catalog[]>(`/catalog/containing/${textId}`);

// 전달된 필드만 수정한다 (undefined 필드는 body에서 빠지고, null은 그대로 전송된다).
export const updateCatalog = ({id, ...catalog}: UpdateCatalogRequest) =>
  http.patch<Catalog>(`/catalog/${id}`, catalog);

export const deleteCatalog = (id: string) =>
  http.delete<unknown>(`/catalog/${id}`);

export const postCatalogCover = ({id, file}: PostCatalogCoverRequest) =>
  uploadWithFieldFallback<unknown>(`/catalog/${id}/cover`, file);

export const addTextToCatalog = ({
  catalogId,
  textId,
}: AddTextToCatalogPayload) =>
  http.post<Catalog>(`/catalog/${catalogId}/texts`, {textId});

export const removeTextFromCatalog = ({
  catalogId,
  textId,
}: RemoveTextFromCatalogPayload) =>
  http.delete<Catalog>(`/catalog/${catalogId}/texts/${textId}`);

export const reorderCatalog = ({id, prevId, nextId}: ReorderCatalogPayload) =>
  http.patch<Catalog>(`/catalog/${id}/reorder`, {
    prevId: prevId ?? null,
    nextId: nextId ?? null,
  });
