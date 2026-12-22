import type {Dayjs} from "dayjs";

import {type TextSearchParams, useSearchTextsQuery} from "@/api/article";

const DATE_FORMAT = "YYYY-MM-DD";

// These screens used the old echo search, which filled in these defaults.
export const withSearchDefaults = (
  params: TextSearchParams,
): TextSearchParams => ({
  q: "",
  sortBy: "latest",
  page: 1,
  limit: 10,
  ...params,
});

// The signed-in user's own posts written between two dates.
export const useMyPostsBetween = (
  userId: string,
  start: Dayjs,
  end: Dayjs,
  limit = 100,
) =>
  useSearchTextsQuery(
    withSearchDefaults({
      authorId: userId,
      startDate: start.format(DATE_FORMAT),
      endDate: end.format(DATE_FORMAT),
      limit,
    }),
    {enabled: !!userId},
  );
