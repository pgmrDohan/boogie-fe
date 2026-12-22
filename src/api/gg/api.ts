import {http} from "@/api/client";

export interface GgItem {
  id?: string;
  _id?: string;
  theme: number;
  title: string;
  description: string;
  isBroadcast?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MyGgsResponse {
  data: GgItem[];
  total: number;
}

export interface GetMyGgsParams {
  page?: number;
  limit?: number;
}

export interface GenerateGgRequest {
  selectedMood: "깊은" | "일상적인" | "창의적인";
}

export type GenerateGgResponse = unknown;

export const getMyGgs = ({page = 1, limit = 20}: GetMyGgsParams = {}) =>
  http.get<MyGgsResponse>("/gg/my", {params: {page, limit}});

export const getGgById = (id: string) => http.get<GgItem>(`/gg/${id}`);

export const generateGg = (payload: GenerateGgRequest) =>
  http.post<GenerateGgResponse>("/gg/generate", payload);
