import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {setContentHidden} from "@/utils";

import {
  deleteBlockUser,
  deleteFellowingUser,
  deleteUser,
  type FollowerInfo,
  getBlocks,
  getFollowerUserId,
  getFollowers,
  getFollowing,
  getUserInfo,
  getUserInfoById,
  getUserReport,
  getUserSearch,
  postBlockText,
  postBlockUser,
  postFellowUser,
  postSignIn,
  postSignUp,
  postUserImage,
  postUserNicknameDuplicated,
  updateUser,
  type UserInfo,
} from "./api";

export const userKeys = {
  all: ["user"] as const,
  info: ["user", "info"] as const,
  infoById: (id: string) => ["user", "info", id] as const,
  followers: (userId?: string) =>
    (userId
      ? ["user", "followers", userId]
      : ["user", "followers"]) as readonly string[],
  following: (userId?: string) =>
    (userId
      ? ["user", "following", userId]
      : ["user", "following"]) as readonly string[],
  blocks: ["user", "blocks"] as const,
  report: ["user", "report"] as const,
  search: (keyword: string) => ["user", "search", keyword] as const,
};

export const useUserNicknameDuplicatedMutation = () =>
  useMutation({mutationFn: postUserNicknameDuplicated});

// 실패 시 서버 메시지는 isHttpError(error) && error.serverMessage 로 읽는다.
export const useSignInMutation = () => useMutation({mutationFn: postSignIn});

export const useSignUpMutation = () => useMutation({mutationFn: postSignUp});

export const useUserInfoQuery = ({enabled = true}: {enabled?: boolean} = {}) =>
  useQuery({queryKey: userKeys.info, queryFn: getUserInfo, enabled});

export const useUserInfoByIdQuery = ({
  enabled = true,
  id,
}: {
  enabled?: boolean;
  id: string;
}) =>
  useQuery({
    queryKey: userKeys.infoById(id),
    queryFn: () => getUserInfoById(id),
    enabled,
  });

export const useUpdateUserMutation = () =>
  useMutation({mutationFn: updateUser});

export const useDeleteUserMutation = () =>
  useMutation({mutationFn: deleteUser});

export const useFollowersQuery = ({
  enabled = true,
  userId,
}: {enabled?: boolean; userId?: string} = {}) =>
  useQuery({
    queryKey: userKeys.followers(userId),
    queryFn: () => getFollowers({userId}),
    enabled,
  });

export const useFollowingQuery = ({
  enabled = true,
  userId,
}: {enabled?: boolean; userId?: string} = {}) =>
  useQuery({
    queryKey: userKeys.following(userId),
    queryFn: () => getFollowing({userId}),
    enabled,
  });

const toFollowerInfoFromUserInfo = (userInfo: UserInfo): FollowerInfo => ({
  id: userInfo.id,
  username: userInfo.username,
  description: userInfo.description ?? "",
  profileImage: userInfo.profileImage,
  numOfChars: 0,
  fellowerCount: userInfo.fellowerCount,
  fellowingCount: userInfo.fellowingCount,
  writtenTextCount: 0,
  writtenTexts: [],
  isCloseFriend: true,
});

const adjustFellowingCount = (queryClient: QueryClient, delta: number) => {
  queryClient.setQueryData<UserInfo>(userKeys.info, (old) =>
    old
      ? {...old, fellowingCount: Math.max(0, old.fellowingCount + delta)}
      : old,
  );
};

const invalidateFollowQueries = (
  queryClient: QueryClient,
  {includeFollowing = true}: {includeFollowing?: boolean} = {},
) => {
  if (includeFollowing) {
    queryClient.invalidateQueries({queryKey: userKeys.following()});
  }
  queryClient.invalidateQueries({queryKey: userKeys.followers()});
  queryClient.invalidateQueries({queryKey: userKeys.info});
};

type FollowMutationContext = {
  previousFollowers: FollowerInfo[] | undefined;
  previousUserInfo: UserInfo | undefined;
};

// 낙관적 업데이트 실패 시 팔로워 목록과 내 정보를 되돌린다.
const rollbackFollow = (
  queryClient: QueryClient,
  context: FollowMutationContext | undefined,
) => {
  if (context?.previousFollowers !== undefined) {
    queryClient.setQueryData(userKeys.followers(), context.previousFollowers);
  }
  if (context?.previousUserInfo !== undefined) {
    queryClient.setQueryData(userKeys.info, context.previousUserInfo);
  }
};

export const useFellowUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postFellowUser,
    onMutate: async (targetUserId): Promise<FollowMutationContext> => {
      await queryClient.cancelQueries({queryKey: userKeys.following()});
      await queryClient.cancelQueries({queryKey: userKeys.followers()});

      const previousFollowers = queryClient.getQueryData<FollowerInfo[]>(
        userKeys.followers(),
      );
      const previousUserInfo = queryClient.getQueryData<UserInfo>(
        userKeys.info,
      );

      adjustFellowingCount(queryClient, 1);

      const followerUser = previousFollowers?.find(
        (user) => getFollowerUserId(user) === targetUserId,
      );

      if (followerUser) {
        queryClient.setQueryData<FollowerInfo[]>(
          userKeys.followers(),
          (old) =>
            old?.map((user) =>
              getFollowerUserId(user) === targetUserId
                ? {...user, isCloseFriend: true}
                : user,
            ) ?? old,
        );
      }

      return {previousFollowers, previousUserInfo};
    },
    onSuccess: (_data, targetUserId) => {
      const following = queryClient.getQueryData<FollowerInfo[]>(
        userKeys.following(),
      );
      const followers = queryClient.getQueryData<FollowerInfo[]>(
        userKeys.followers(),
      );

      if (
        !following?.some((user) => getFollowerUserId(user) === targetUserId)
      ) {
        const followerUser = followers?.find(
          (user) => getFollowerUserId(user) === targetUserId,
        );
        const userInfo = queryClient.getQueryData<UserInfo>(
          userKeys.infoById(targetUserId),
        );
        const userToAdd = followerUser
          ? {...followerUser, isCloseFriend: true}
          : userInfo
            ? toFollowerInfoFromUserInfo(userInfo)
            : null;

        if (userToAdd) {
          queryClient.setQueryData<FollowerInfo[]>(
            userKeys.following(),
            (old) => (old ? [...old, userToAdd] : [userToAdd]),
          );
        }
      }
    },
    onError: (_error, _targetUserId, context) =>
      rollbackFollow(queryClient, context),
    onSettled: () => invalidateFollowQueries(queryClient),
  });
};

export const useUnfellowUserMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteFellowingUser,
    onMutate: async (targetUserId): Promise<FollowMutationContext> => {
      await queryClient.cancelQueries({queryKey: userKeys.following()});
      await queryClient.cancelQueries({queryKey: userKeys.followers()});

      const previousFollowers = queryClient.getQueryData<FollowerInfo[]>(
        userKeys.followers(),
      );
      const previousUserInfo = queryClient.getQueryData<UserInfo>(
        userKeys.info,
      );

      adjustFellowingCount(queryClient, -1);

      queryClient.setQueryData<FollowerInfo[]>(
        userKeys.followers(),
        (old) =>
          old?.map((user) =>
            getFollowerUserId(user) === targetUserId
              ? {...user, isCloseFriend: false}
              : user,
          ) ?? old,
      );

      return {previousFollowers, previousUserInfo};
    },
    onError: (_error, _targetUserId, context) =>
      rollbackFollow(queryClient, context),
    onSettled: () =>
      invalidateFollowQueries(queryClient, {includeFollowing: false}),
  });
};

export const useBlocksQuery = ({enabled = true}: {enabled?: boolean} = {}) =>
  useQuery({queryKey: userKeys.blocks, queryFn: getBlocks, enabled});

export const useUnblockUserMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBlockUser,
    onSuccess: (_data, userId) => {
      setContentHidden("users", userId, false);
      queryClient.invalidateQueries({queryKey: ["text", "feed"]});
      queryClient.invalidateQueries({queryKey: userKeys.following()});
    },
  });
};

export const useBlockUserMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postBlockUser,
    onSuccess: (_data, userId) => {
      setContentHidden("users", userId);
      // Local filtering takes effect before any network refresh completes.
      queryClient.cancelQueries({queryKey: ["text", "feed"]});
      queryClient.invalidateQueries({queryKey: ["text", "feed"]});
      queryClient.invalidateQueries({queryKey: userKeys.following()});
      queryClient.invalidateQueries({queryKey: userKeys.blocks});
    },
  });
};

export const useBlockTextMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postBlockText,
    onSuccess: (_data, textId) => {
      setContentHidden("texts", textId);
      queryClient.invalidateQueries({queryKey: ["text", "feed"]});
      // Flip batches are filtered locally without resetting the reading session.
    },
  });
};

export const useUploadUserImageMutation = () =>
  useMutation({mutationFn: postUserImage});

// 이번 달 작성글이 5편 미만이면 400이므로 재시도하지 않는다.
export const useUserReportQuery = ({
  enabled = true,
}: {enabled?: boolean} = {}) =>
  useQuery({
    queryKey: userKeys.report,
    queryFn: getUserReport,
    enabled,
    retry: false,
  });

export const useUserSearchQuery = (keyword: string) =>
  useQuery({
    queryKey: userKeys.search(keyword),
    queryFn: () => getUserSearch(keyword),
    enabled: keyword.length > 0,
  });
