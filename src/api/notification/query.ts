import {useMutation, useQuery} from "@tanstack/react-query";

import {getNotifications, updateNotificationSetting} from "./api";

export const notificationKeys = {all: ["notifications"] as const};

export const useNotificationsQuery = () =>
  useQuery({queryKey: notificationKeys.all, queryFn: getNotifications});

export const useUpdateNotificationSettingMutation = () =>
  useMutation({mutationFn: updateNotificationSetting});
