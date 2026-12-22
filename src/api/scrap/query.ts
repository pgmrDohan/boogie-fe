import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {searchAllTexts, type TextSearchItem} from "@/api/article";

import {
  addTextToScrapbook,
  createScrapbook,
  deleteScrapbook,
  getScrapbookById,
  getScrapbookCover,
  getUserScrapbooks,
  getUserScraps,
  postScrapbookCover,
  removeTextFromScrapbook,
  reorderScrapbook,
  type ScrapbookCover,
  updateScrapbook,
} from "./api";

export const scrapKeys = {
  userScraps: ["user", "scraps"] as const,
  userScrapbooks: ["user", "scrapbooks"] as const,
  detail: (id: string) => ["scrapbook", id] as const,
  cover: (id: string) => ["scrapbook", id, "cover"] as const,
};

export const useUserScrapsQuery = ({enabled = true} = {}) =>
  useQuery({queryKey: scrapKeys.userScraps, queryFn: getUserScraps, enabled});

export const useUserScrapbooksQuery = ({enabled = true} = {}) =>
  useQuery({
    queryKey: scrapKeys.userScrapbooks,
    queryFn: getUserScrapbooks,
    enabled,
  });

export const useScrapbookByIdQuery = ({
  id,
  enabled = true,
}: {id?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: scrapKeys.detail(id ?? ""),
    queryFn: () => getScrapbookById(id ?? ""),
    enabled: enabled && !!id,
  });

export const useScrapbookCoverQuery = ({
  id,
  enabled = true,
}: {id?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: scrapKeys.cover(id ?? ""),
    queryFn: () => getScrapbookCover(id ?? ""),
    enabled: enabled && !!id,
  });

export const useScrapbookCoversQuery = (ids: string[]) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  const coverQueries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: scrapKeys.cover(id),
      queryFn: () => getScrapbookCover(id),
    })),
  });

  const coverMap = uniqueIds.reduce<Record<string, ScrapbookCover | undefined>>(
    (acc, id, index) => {
      acc[id] = coverQueries[index]?.data;
      return acc;
    },
    {},
  );

  return {coverMap, isLoading: coverQueries.some((query) => query.isLoading)};
};

export type ScrappedText = {text: TextSearchItem; scrapbookIds: string[]};

// Every text saved in any of the given scrapbooks, newest first, with the
// scrapbooks holding it (/user/scraps returns no text ids, so the scrapbooks
// are the source). Keyed under ["text", "search"], which scrap mutations
// invalidate.
export const useScrappedTextsQuery = (scrapbookIds: string[]) => {
  const ids = [...new Set(scrapbookIds.filter(Boolean))];
  const queries = useQueries({
    queries: ids.map((scrapbookId) => ({
      queryKey: ["text", "search", "all", {scrapbookId}] as const,
      queryFn: () => searchAllTexts({scrapbookId, sortBy: "latest", limit: 50}),
    })),
  });

  const byText = new Map<string, ScrappedText>();
  ids.forEach((scrapbookId, index) => {
    for (const text of queries[index]?.data ?? []) {
      if (!text.id) continue;
      const entry = byText.get(text.id);
      if (entry) entry.scrapbookIds.push(scrapbookId);
      else byText.set(text.id, {text, scrapbookIds: [scrapbookId]});
    }
  });
  const data = [...byText.values()].sort(
    (a, b) =>
      new Date(b.text.generatedDate).getTime() -
      new Date(a.text.generatedDate).getTime(),
  );

  return {data, isLoading: queries.some((query) => query.isLoading)};
};

export const useCreateScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createScrapbook,
    // 목록을 다시 불러온다
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
    },
  });
};

export const useUpdateScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateScrapbook,
    // 목록과 상세를 다시 불러온다
    onSuccess: (data) => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
      queryClient.invalidateQueries({queryKey: scrapKeys.detail(data.id)});
    },
  });
};

export const useDeleteScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteScrapbook,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
    },
  });
};

export const useAddTextToScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addTextToScrapbook,
    onSuccess: (_, {scrapbookId}) => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
      queryClient.invalidateQueries({queryKey: scrapKeys.detail(scrapbookId)});
      queryClient.invalidateQueries({queryKey: scrapKeys.cover(scrapbookId)});
      queryClient.invalidateQueries({queryKey: scrapKeys.userScraps});
      queryClient.invalidateQueries({queryKey: ["text", "search"]});
    },
  });
};

export const useRemoveTextFromScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeTextFromScrapbook,
    onSuccess: (_, {scrapbookId}) => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
      queryClient.invalidateQueries({queryKey: scrapKeys.detail(scrapbookId)});
      queryClient.invalidateQueries({queryKey: scrapKeys.cover(scrapbookId)});
      queryClient.invalidateQueries({queryKey: scrapKeys.userScraps});
      queryClient.invalidateQueries({queryKey: ["text", "search"]});
    },
  });
};

export const useUploadScrapbookCoverMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postScrapbookCover,
    onSuccess: (_, {id}) => {
      queryClient.invalidateQueries({queryKey: scrapKeys.cover(id)});
      queryClient.invalidateQueries({queryKey: scrapKeys.detail(id)});
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
    },
  });
};

export const useReorderScrapbookMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reorderScrapbook,
    onSuccess: (data) => {
      queryClient.invalidateQueries({queryKey: scrapKeys.userScrapbooks});
      queryClient.invalidateQueries({queryKey: scrapKeys.detail(data.id)});
    },
  });
};
