import {http} from "@/api/client";

export type Notification = {
  title: string;
  description: string;
  url: string;
  isRead: boolean;
  createdAt: string;
};

export type UpdateNotificationSettingResponse = {
  success: boolean;
  allowNotification: boolean;
};

export const getNotifications = () => http.get<Notification[]>("/notification");

export const updateNotificationSetting = (allowNotification: boolean) =>
  http.put<UpdateNotificationSettingResponse>("/user/notification", {
    allowNotification,
  });
