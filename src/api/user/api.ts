import {http} from "@/api/client";

export interface UserInfo {
  id: string;
  profileImage: string;
  username: string;
  description?: string;
  theme?: number;
  fellowerCount: number;
  fellowingCount: number;
  routineDays?: number;
  topics?: string[];
  subscription?: boolean;
  allowNotification?: boolean;
  allowSearch?: boolean;
  writtenTexts?: WrittenText[];
  isCloseFriend?: boolean;
}

export interface WrittenText {
  id: string;
  exposure: number;
  title: string;
  image: string;
  text: string;
  star: boolean;
  generatedDate: string;
  commentCount: number;
}

export interface FollowerInfo {
  id?: string;
  _id?: string;
  username: string;
  description: string;
  numOfChars: number;
  profileImage: string;
  fellowerCount: number;
  fellowingCount: number;
  writtenTextCount: number;
  writtenTexts: WrittenText[];
  isCloseFriend: boolean;
}

export const getFollowerUserId = (user: Pick<FollowerInfo, "id" | "_id">) =>
  user.id ?? user._id ?? "";

export interface BlockedUserInfo {
  id: string;
  username: string;
  profileImage?: string;
  fellowerCount: number;
  fellowingCount: number;
  numOfChars: number;
  writtenTextCount: number;
  allowSearch: boolean;
  allowNotification: boolean;
  theme: number;
  routineDays: number;
  subscription: boolean;
}

export interface UnblockUserResponse {
  success: boolean;
  message: string;
}

export interface BlockUserResponse {
  success: boolean;
  message: string;
}

export interface BlockTextResponse {
  success: boolean;
  message: string;
}

export interface FellowActionResponse {
  success: boolean;
  message: string;
}

export interface UploadUserImageResponse {
  profileImage?: string;
  success?: boolean;
  message?: string;
}

export interface UploadUserImageRequest {
  file: Blob;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

export interface UpdateUserRequest {
  username?: string;
  description?: string;
  theme?: number;
  routineDays?: number;
  allowSearch?: boolean;
}

export const postUserNicknameDuplicated = ({nickname}: {nickname: string}) =>
  http.post<boolean>("/user/duplicated", {username: nickname});

// 서버 필드명은 소문자 authid.
export const postSignIn = ({email, authId}: {email: string; authId: string}) =>
  http.post<AuthTokenResponse>("/user/auth", {email, authid: authId});

export const postSignUp = ({email, authId}: {email: string; authId: string}) =>
  http.post<AuthTokenResponse>("/user", {email, authid: authId});

export const getUserInfo = () => http.get<UserInfo>("/user");

export const getUserInfoById = (id: string) =>
  http.get<UserInfo>(`/user/${id}`);

// JSON.stringify drops undefined fields, so only the fields passed are sent.
export const updateUser = ({
  username,
  description,
  theme,
  routineDays,
  allowSearch,
}: UpdateUserRequest) =>
  http.put<UserInfo>("/user", {
    username,
    description,
    theme,
    routineDays,
    allowSearch,
  });

export const deleteUser = () => http.delete<unknown>("/user");

export const getFollowers = ({userId}: {userId?: string} = {}) =>
  http.get<FollowerInfo[]>(
    userId ? `/user/${userId}/fellower` : "/user/fellower",
  );

export const getFollowing = ({userId}: {userId?: string} = {}) =>
  http.get<FollowerInfo[]>(
    userId ? `/user/${userId}/fellowing` : "/user/fellowing",
  );

export const postFellowUser = (id: string) =>
  http.post<FellowActionResponse>(`/user/fellow/${id}`);

export const deleteFellowingUser = (id: string) =>
  http.delete<FellowActionResponse>(`/user/fellowing/${id}`);

export const getBlocks = () => http.get<BlockedUserInfo[]>("/user/blocks");

export const deleteBlockUser = (id: string) =>
  http.delete<UnblockUserResponse>(`/user/block/${id}`);

export const postBlockUser = (id: string) =>
  http.post<BlockUserResponse>(`/user/block/${id}`);

export const postBlockText = (id: string) =>
  http.post<BlockTextResponse>(`/user/block-text/${id}`);

export const postUserImage = ({file}: UploadUserImageRequest) => {
  const form = new FormData();
  form.append("image", file);
  return http.post<UploadUserImageResponse>("/user/image", form);
};

export interface UserSearchResult {
  id: string;
  username: string;
  description?: string;
  profileImage?: string;
  fellowerCount: number;
  fellowingCount: number;
}

export const getUserSearch = (keyword: string) =>
  http.get<UserSearchResult[]>("/user/search", {params: {keyword}});

export interface UserReportFeaturedEntry {
  entry_id: string;
  title: string;
  display_quote: string;
  analysis: string;
}

export interface UserReportKeySentence {
  entry_id: string;
  title: string;
  sentence: string;
}

export interface UserReportMonthlyKeywords {
  emotion: string;
  topics: string[];
}

export interface UserReportWritingProfile {
  keywords: string[];
  insight: string;
}

export interface UserReport {
  monthly_thesis: string;
  monthly_keywords: UserReportMonthlyKeywords;
  monthly_insight: string;
  featured_entry: UserReportFeaturedEntry;
  key_sentences: UserReportKeySentence[];
  writing_profile: UserReportWritingProfile;
}

// 이번 달 작성글이 기준(5편) 미만이면 400으로 응답한다.
export const getUserReport = () => http.get<UserReport>("/user/report");
