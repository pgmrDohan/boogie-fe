import {http} from "@/api/client";

export type LogCover = {url?: string; backgroundColor?: string} | string | null;

export type LogTextOwner =
  | {id?: string; _id?: string; username?: string; profileImage?: string}
  | string
  | null;

export interface LoggedText {
  id?: string;
  _id?: string;
  title?: string;
  text?: string;
  generatedDate?: string;
  image?: string | null;
  cover?: LogCover;
  shine?: number | null;
  commentCount?: number | null;
  owner?: LogTextOwner;
}

export interface ViewLogItem {
  id?: string;
  _id?: string;
  text?: LoggedText | null;
  completionRate?: number;
  createdAt: string;
}

export interface ScrapLogItem {
  id?: string;
  _id?: string;
  text?: LoggedText | null;
  scrapbookId?: string;
  createdAt: string;
}

export interface LogListResponse<TItem> {
  data: TItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LogListParams {
  page?: number;
  limit?: number;
}

export const getViewLogs = ({page = 1, limit = 10}: LogListParams = {}) =>
  http.get<LogListResponse<ViewLogItem>>("/log/views", {params: {page, limit}});

export const getScrapLogs = ({page = 1, limit = 10}: LogListParams = {}) =>
  http.get<LogListResponse<ScrapLogItem>>("/log/scraps", {
    params: {page, limit},
  });
