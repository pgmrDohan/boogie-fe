import {
  type QueryClient,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  addTextToCatalog,
  type Catalog,
  type CatalogCover,
  createCatalog,
  deleteCatalog,
  getCatalogById,
  getCatalogCover,
  getCatalogs,
  getCatalogsContainingText,
  postCatalogCover,
  removeTextFromCatalog,
  reorderCatalog,
  updateCatalog,
} from "./api";

export const catalogKeys = {
  all: ["catalog"] as const,
  lists: ["catalog", "list"] as const,
  list: (authorId?: string) => ["catalog", "list", authorId ?? "me"] as const,
  detail: (id: string) => ["catalog", id] as const,
  cover: (id: string) => ["catalog", id, "cover"] as const,
  containing: (textId: string) => ["catalog", "containing", textId] as const,
};

// 응답의 _id/id가 없으면 요청에 쓴 id로 대신한다.
const catalogIdOf = (data: Catalog, fallbackId: string) =>
  data._id || data.id || fallbackId;

const invalidateCatalogTexts = (queryClient: QueryClient, id: string) => {
  queryClient.invalidateQueries({queryKey: catalogKeys.lists});
  if (id) {
    queryClient.invalidateQueries({queryKey: catalogKeys.detail(id)});
    queryClient.invalidateQueries({queryKey: catalogKeys.cover(id)});
  }
  queryClient.invalidateQueries({queryKey: ["text", "search"]});
};

export const useCatalogsQuery = ({
  authorId,
  enabled = true,
}: {authorId?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: catalogKeys.list(authorId),
    queryFn: () => getCatalogs({authorId}),
    enabled,
  });

export const useCatalogByIdQuery = ({
  id,
  enabled = true,
}: {id?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: catalogKeys.detail(id ?? ""),
    queryFn: () => getCatalogById(id ?? ""),
    enabled: enabled && !!id,
  });

export const useCatalogCoverQuery = ({
  id,
  enabled = true,
}: {id?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: catalogKeys.cover(id ?? ""),
    queryFn: () => getCatalogCover(id ?? ""),
    enabled: enabled && !!id,
  });

export const useCatalogCoversQuery = (ids: string[]) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  const coverQueries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: catalogKeys.cover(id),
      queryFn: () => getCatalogCover(id),
    })),
  });

  const coverMap = uniqueIds.reduce<Record<string, CatalogCover | undefined>>(
    (acc, id, index) => {
      acc[id] = coverQueries[index]?.data;
      return acc;
    },
    {},
  );

  return {coverMap, isLoading: coverQueries.some((query) => query.isLoading)};
};

export const useCatalogsContainingTextsQuery = (textIds: string[]) => {
  const uniqueTextIds = [...new Set(textIds.filter(Boolean))];
  const queries = useQueries({
    queries: uniqueTextIds.map((textId) => ({
      queryKey: catalogKeys.containing(textId),
      queryFn: () => getCatalogsContainingText(textId),
    })),
  });

  const containingMap = uniqueTextIds.reduce<Record<string, Catalog[]>>(
    (acc, textId, index) => {
      acc[textId] = queries[index]?.data ?? [];
      return acc;
    },
    {},
  );

  return {containingMap, isLoading: queries.some((query) => query.isLoading)};
};

export const useCreateCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCatalog,
    // 활성 목록을 다시 불러온 뒤에 호출자의 onSuccess가 실행된다.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: catalogKeys.lists,
        refetchType: "active",
      }),
  });
};

export const useUpdateCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCatalog,
    onSuccess: (data, {id}) => {
      queryClient.invalidateQueries({queryKey: catalogKeys.lists});
      queryClient.invalidateQueries({
        queryKey: catalogKeys.detail(catalogIdOf(data, id)),
      });
    },
  });
};

export const useAddTextToCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addTextToCatalog,
    onSuccess: (data, {catalogId}) =>
      invalidateCatalogTexts(queryClient, catalogIdOf(data, catalogId)),
  });
};

export const useDeleteCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCatalog,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({queryKey: catalogKeys.lists});
      queryClient.invalidateQueries({queryKey: catalogKeys.detail(id)});
    },
  });
};

export const useRemoveTextFromCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeTextFromCatalog,
    onSuccess: (data, {catalogId}) =>
      invalidateCatalogTexts(queryClient, catalogIdOf(data, catalogId)),
  });
};

export const useReorderCatalogMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reorderCatalog,
    onSuccess: (data, {id}) => {
      queryClient.invalidateQueries({queryKey: catalogKeys.lists});
      queryClient.invalidateQueries({
        queryKey: catalogKeys.detail(catalogIdOf(data, id)),
      });
    },
  });
};

export const useUploadCatalogCoverMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCatalogCover,
    onSuccess: (_, {id}) => {
      queryClient.invalidateQueries({queryKey: catalogKeys.cover(id)});
      queryClient.invalidateQueries({queryKey: catalogKeys.detail(id)});
      queryClient.invalidateQueries({queryKey: catalogKeys.lists});
    },
  });
};
