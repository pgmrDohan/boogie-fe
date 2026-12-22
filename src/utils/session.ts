import {storage} from "./storage";

const ACCESS_TOKEN = "accessToken";
const REFRESH_TOKEN = "refreshToken";
const USER_ID = "userId";

export type Session = {
  accessToken: string;
  refreshToken: string;
  userId: string;
};

export const session = {
  keys: {accessToken: ACCESS_TOKEN, userId: USER_ID},

  getAccessToken: () => storage.get(ACCESS_TOKEN),

  getUserId: () => storage.get(USER_ID),

  save({accessToken, refreshToken, userId}: Session) {
    storage.set(ACCESS_TOKEN, accessToken);
    storage.set(REFRESH_TOKEN, refreshToken);
    storage.set(USER_ID, userId);
  },

  clear() {
    storage.remove(ACCESS_TOKEN);
    storage.remove(REFRESH_TOKEN);
    storage.remove(USER_ID);
  },
};
