import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  type CommentItem,
  deleteComment,
  deleteCommentShine,
  getCommentsByTextId,
  patchComment,
  postComment,
  postCommentShine,
} from "./api";

export const commentKeys = {
  all: ["comment"] as const,
  byText: (textId: string) => ["comment", "text", textId] as const,
};

// 댓글 목록과 함께 글 상세(commentCount)와 피드를 갱신한다.
const invalidateCommentRelatedQueries = (
  queryClient: QueryClient,
  textId: string,
) => {
  queryClient.invalidateQueries({queryKey: commentKeys.byText(textId)});
  queryClient.invalidateQueries({queryKey: ["text", "detail", textId]});
  queryClient.invalidateQueries({queryKey: ["text", "feed"]});
};

export const useCommentsByTextIdQuery = (
  textId: string | undefined,
  {enabled = true} = {},
) =>
  useQuery({
    queryKey: commentKeys.byText(textId ?? ""),
    queryFn: () => getCommentsByTextId(textId ?? ""),
    enabled: enabled && !!textId,
  });

export const useCreateCommentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postComment,
    onSuccess: (_, {text}) => {
      invalidateCommentRelatedQueries(queryClient, text);
    },
  });
};

// 빛내기 응답의 text(글 id)로 관련 쿼리를 갱신한다.
const useCommentShineMutation = (
  mutationFn: (commentId: string) => Promise<CommentItem>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      const textId = typeof data.text === "string" ? data.text : "";
      if (textId) invalidateCommentRelatedQueries(queryClient, textId);
    },
  });
};

export const useShineCommentMutation = () =>
  useCommentShineMutation(postCommentShine);

export const useUnshineCommentMutation = () =>
  useCommentShineMutation(deleteCommentShine);

export const useUpdateCommentMutation = ({textId}: {textId: string}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: patchComment,
    onSuccess: () => {
      invalidateCommentRelatedQueries(queryClient, textId);
    },
  });
};

export const useDeleteCommentMutation = ({textId}: {textId: string}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: () => {
      invalidateCommentRelatedQueries(queryClient, textId);
    },
  });
};
