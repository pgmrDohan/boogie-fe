import dayjs from "dayjs";

import {getTextById} from "@/api/article";
import {http} from "@/api/client";
import {storage} from "@/utils";

const TODAY_YG_DATE_KEY = "todayYgDate";
const TODAY_YG_CACHE_KEY = "todayYgCache";

export interface YgItem {
  _id: string;
  owner: string;
  textId: string;
  coverImage?: string;
  explanation?: string;
  category?: number;
  type?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TodayInspirationArticle {
  id: string;
  textId: string;
  title: string;
  description: string;
  image?: string;
  coverImage?: string;
  explanation?: string;
  generatedDate?: string;
}

export const getTodayKey = () => dayjs().format("YYYY-MM-DD");

// 오늘 받은(또는 생성한) 영감을 날짜와 함께 저장해, 같은 날에는 다시 생성하지 않는다.
const isSameDayCache = () => storage.get(TODAY_YG_DATE_KEY) === getTodayKey();

const setCachedYgs = (items: YgItem[]) => {
  storage.set(TODAY_YG_DATE_KEY, getTodayKey());
  storage.setJSON(TODAY_YG_CACHE_KEY, items);
};

const getCachedYgs = (): YgItem[] => {
  if (!isSameDayCache()) {
    return [];
  }

  const parsed = storage.getJSON<unknown>(TODAY_YG_CACHE_KEY, []);
  return Array.isArray(parsed) ? (parsed as YgItem[]) : [];
};

export const getYgs = () => http.get<YgItem[]>("/yg");

export const generateYgs = () => http.post<YgItem[]>("/yg/generate");

const hydrateTodayInspirations = async (items: YgItem[]) => {
  const hydrated = await Promise.all(
    items.slice(0, 3).map(async (item) => {
      try {
        const detail = await getTextById(item.textId);
        const article: TodayInspirationArticle = {
          id: item._id,
          textId: item.textId,
          title: detail.Page.title,
          description: detail.Page.text,
          image: detail.Page.image || item.coverImage,
          coverImage: item.coverImage,
          explanation: item.explanation,
          generatedDate: detail.Page.generatedDate,
        };

        return article;
      } catch {
        return null;
      }
    }),
  );

  return hydrated.filter(
    (item): item is TodayInspirationArticle => item !== null,
  );
};

const generateAndCache = async () => {
  const generated = await generateYgs();
  setCachedYgs(generated);
  return hydrateTodayInspirations(generated);
};

export const ensureTodayInspirations = async () => {
  const cached = getCachedYgs();

  try {
    const todayYgs = await getYgs();

    if (todayYgs.length > 0) {
      setCachedYgs(todayYgs);
      return hydrateTodayInspirations(todayYgs);
    }

    // await: 생성 실패도 아래 catch에서 처리한다.
    if (!isSameDayCache()) {
      return await generateAndCache();
    }

    return hydrateTodayInspirations(cached);
  } catch {
    if (cached.length > 0) {
      return hydrateTodayInspirations(cached);
    }

    if (!isSameDayCache()) {
      return generateAndCache();
    }

    return [];
  }
};
