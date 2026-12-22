import {useQuery} from "@tanstack/react-query";

import {
  getLingeringText,
  getMostShinedComment,
  getMostShinedTexts,
} from "./api";

export const echoKeys = {
  all: ["echo"] as const,
  lingering: ["echo", "lingering"] as const,
  mostShined: ["echo", "mostshined"] as const,
};

/**
 * 오늘의 여운 가져오기 Hook
 * 데이터가 없으면(204) null을 돌려준다.
 */
export const useLingeringTextQuery = ({enabled = true} = {}) =>
  useQuery({
    queryKey: echoKeys.lingering,
    queryFn: getLingeringText,
    enabled,
    staleTime: 1000 * 60 * 5, // 5분
    retry: false, // 204는 재시도하지 않음
  });

/**
 * 오늘의 빛내기 가져오기 Hook
 * 데이터가 없으면(204) null을 돌려준다.
 */
export const useMostShinedTextsQuery = ({enabled = true} = {}) =>
  useQuery({
    queryKey: echoKeys.mostShined,
    queryFn: getMostShinedTexts,
    enabled,
    staleTime: 1000 * 60 * 5, // 5분
    retry: false, // 204는 재시도하지 않음
  });

/**
 * 오늘의 댓글 가져오기 Hook
 * 데이터가 없으면(204) null을 돌려준다.
 */
export const useMostShinedCommentQuery = ({enabled = true} = {}) =>
  useQuery({
    queryKey: ["comment", "mostshined"],
    queryFn: getMostShinedComment,
    enabled,
    staleTime: 1000 * 60 * 5, // 5분
    retry: false, // 204는 재시도하지 않음
  });
