import {useQuery} from "@tanstack/react-query";

import {getFlipTexts} from "./api";

// 피드 키는 text 도메인 소유(["text", "feed"], ["text", "flip"])라 그대로 쓴다.

/**
 * Flip 글 목록 가져오기 Hook
 */
export const useFlipTextsQuery = () =>
  useQuery({
    queryKey: ["text", "flip"],
    queryFn: getFlipTexts,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 30,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
