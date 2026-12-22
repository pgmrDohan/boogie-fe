import {useInfiniteQuery} from "@tanstack/react-query";

import {getScrapLogs, getViewLogs, type LogListResponse} from "./api";

// userId는 요청에 쓰이지 않지만 사용자별로 캐시를 나누기 위해 키에 포함한다.
export const logKeys = {
  all: ["log"] as const,
  views: (userId: string | undefined, limit: number) =>
    ["log", "views", userId, limit] as const,
  scraps: (userId: string | undefined, limit: number) =>
    ["log", "scraps", userId, limit] as const,
};

const getNextPageParam = <TItem>(lastPage: LogListResponse<TItem>) =>
  lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined;

type LogsQueryOptions = {userId?: string; limit?: number; enabled?: boolean};

export const useViewLogsInfiniteQuery = ({
  userId,
  limit = 10,
  enabled = true,
}: LogsQueryOptions) =>
  useInfiniteQuery({
    queryKey: logKeys.views(userId, limit),
    queryFn: ({pageParam}) => getViewLogs({page: pageParam, limit}),
    initialPageParam: 1,
    getNextPageParam,
    enabled: enabled && !!userId,
    staleTime: 1000 * 30,
  });

export const useScrapLogsInfiniteQuery = ({
  userId,
  limit = 10,
  enabled = true,
}: LogsQueryOptions) =>
  useInfiniteQuery({
    queryKey: logKeys.scraps(userId, limit),
    queryFn: ({pageParam}) => getScrapLogs({page: pageParam, limit}),
    initialPageParam: 1,
    getNextPageParam,
    enabled: enabled && !!userId,
    staleTime: 1000 * 30,
  });
