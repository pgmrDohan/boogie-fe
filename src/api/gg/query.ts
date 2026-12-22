import {useMutation, useQuery} from "@tanstack/react-query";

import {generateGg, getGgById, getMyGgs, type GetMyGgsParams} from "./api";

// userId는 요청에 쓰이지 않지만 사용자별로 캐시를 나누기 위해 키에 포함한다.
export const ggKeys = {
  all: ["gg"] as const,
  my: (userId: string | undefined, params: GetMyGgsParams) =>
    ["gg", "my", userId, params] as const,
  detail: (id: string) => ["gg", id] as const,
};

export const useMyGgsQuery = (
  params: GetMyGgsParams = {},
  {userId, enabled = true}: {userId?: string; enabled?: boolean} = {},
) =>
  useQuery({
    queryKey: ggKeys.my(userId, params),
    queryFn: () => getMyGgs(params),
    enabled: enabled && !!userId,
    staleTime: 1000 * 60,
  });

export const useGgByIdQuery = (id: string, enabled = true) =>
  useQuery({
    queryKey: ggKeys.detail(id),
    queryFn: () => getGgById(id),
    enabled: enabled && !!id,
  });

export const useGenerateGgMutation = () =>
  useMutation({mutationFn: generateGg});
