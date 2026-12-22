import {useMutation, useQueryClient} from "@tanstack/react-query";

import {postReport} from "./api";

export const useCreateReportMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postReport,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ["text", "feed"]});
      // 플립 화면은 피드를 로컬 캐시로 유지하며 읽는 중이라, 여기서 무효화하면
      // 신고 직후 플립 전체가 처음부터 다시 로드되어 버린다.
    },
  });
};
