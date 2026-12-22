import {useQuery} from "@tanstack/react-query";

import {ensureTodayInspirations, getTodayKey} from "./api";

// 날짜가 키에 들어가 있어 자정이 지나면 새로 받아온다.
export const ygKeys = {
  all: ["yg"] as const,
  today: (userId: string | undefined, todayKey: string) =>
    ["yg", "today", userId, todayKey] as const,
};

export const useTodayInspirationsQuery = ({
  userId,
  enabled = true,
}: {userId?: string; enabled?: boolean} = {}) =>
  useQuery({
    queryKey: ygKeys.today(userId, getTodayKey()),
    queryFn: ensureTodayInspirations,
    enabled: enabled && !!userId,
    staleTime: 1000 * 60,
  });
