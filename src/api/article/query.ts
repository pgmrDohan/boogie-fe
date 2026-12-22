import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  deleteText,
  deleteTextShine,
  getTextById,
  getTextFeed,
  postArticle,
  postTextImage,
  postTextShine,
  searchTexts,
  type TextDetailResponse,
  type TextSearchParams,
  updateArticle,
} from "./api";

export const textKeys = {
  all: ["text"] as const,
  feed: ["text", "feed"] as const,
  flip: ["text", "flip"] as const,
  search: (params: TextSearchParams) => ["text", "search", params] as const,
  searchPages: (params: Omit<TextSearchParams, "page">) =>
    ["text", "search", "pages", params] as const,
  detail: (id: string) => ["text", "detail", id] as const,
};

export const useTextFeedQuery = () =>
  useQuery({queryKey: textKeys.feed, queryFn: getTextFeed});

export const useSearchTextsQuery = (
  params: TextSearchParams,
  {enabled = true} = {},
) =>
  useQuery({
    queryKey: textKeys.search(params),
    queryFn: () => searchTexts(params),
    enabled,
  });

// Paged search for scrolling lists; pass the page size as `limit`.
export const useSearchTextsInfiniteQuery = (
  params: Omit<TextSearchParams, "page">,
  {enabled = true} = {},
) =>
  useInfiniteQuery({
    queryKey: textKeys.searchPages(params),
    queryFn: ({pageParam}) => searchTexts({...params, page: pageParam}),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.data.length > 0 && last.pagination.page < last.pagination.lastPage
        ? last.pagination.page + 1
        : undefined,
    enabled,
  });

export const useTextByIdQuery = (
  id: string | undefined,
  {enabled = true} = {},
) =>
  useQuery({
    queryKey: textKeys.detail(id ?? ""),
    queryFn: () => getTextById(id ?? ""),
    enabled: enabled && !!id,
  });

export const useTextByIdsQuery = (ids: string[], {enabled = true} = {}) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  const queries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: textKeys.detail(id),
      queryFn: () => getTextById(id),
      enabled,
    })),
  });

  return {
    data: queries
      .map((query) => query.data)
      .filter((item): item is TextDetailResponse => !!item),
    isLoading: queries.some((query) => query.isLoading),
  };
};

export const usePostArticleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postArticle,
    onSuccess: () => queryClient.invalidateQueries({queryKey: textKeys.all}),
  });
};

export const useUpdateArticleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateArticle,
    onSuccess: (_, {id}) => {
      queryClient.invalidateQueries({queryKey: textKeys.detail(id)});
      queryClient.invalidateQueries({queryKey: textKeys.feed});
    },
  });
};

export const useUploadTextImageMutation = () =>
  useMutation({mutationFn: postTextImage});

const useTextMutation = <T>(
  mutationFn: (id: string) => Promise<T>,
  extraKeys: readonly (readonly string[])[] = [],
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({queryKey: textKeys.detail(id)});
      queryClient.invalidateQueries({queryKey: textKeys.feed});
      for (const queryKey of extraKeys)
        queryClient.invalidateQueries({queryKey});
    },
  });
};

export const useShineTextMutation = () => useTextMutation(postTextShine);

export const useUnshineTextMutation = () => useTextMutation(deleteTextShine);

export const useDeleteTextMutation = () =>
  useTextMutation(deleteText, [textKeys.flip]);
