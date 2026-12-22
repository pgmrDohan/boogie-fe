export const Events = {
  // Auth
  SIGN_IN_INITIATED: "sign_in_initiated",
  SIGN_IN_COMPLETED: "sign_in_completed",

  // Screens
  SCREEN_VIEWED: "screen_viewed",

  // Onboarding
  ONBOARDING_SKIP_PRESSED: "onboarding_skip_pressed",
  ONBOARDING_NEXT_PRESSED: "onboarding_next_pressed",
  ONBOARDING_COMPLETED: "onboarding_completed",

  // Home
  HOME_TAB_SWITCHED: "home_tab_switched",
  HOME_NOTIFICATION_PRESSED: "home_notification_pressed",
  HOME_SCRAP_PRESSED: "home_scrap_pressed",
  HOME_SETTING_PRESSED: "home_setting_pressed",
  HOME_WELCOME_MODAL_DISMISSED: "home_welcome_modal_dismissed",

  // Feed
  FEED_TAB_SWITCHED: "feed_tab_switched",
  FEED_SEARCH_PRESSED: "feed_search_pressed",
  FEED_SCRAP_PRESSED: "feed_scrap_pressed",

  // Follow page
  FOLLOW_PROFILE_SELECTED: "follow_profile_selected",
  FOLLOW_ADD_PRESSED: "follow_add_pressed",

  // Viewer
  VIEWER_SHINE_PRESSED: "viewer_shine_pressed",
  VIEWER_FEEDBACK_CTA_PRESSED: "viewer_feedback_cta_pressed",

  // Flip
  FLIP_CARD_VIEWED: "flip_card_viewed",
  FLIP_BOTTOMSHEET_OPENED: "flip_bottomsheet_opened",
  FLIP_PAGE_CHANGED: "flip_page_changed",
  FLIP_FELLOW_PRESSED: "flip_fellow_pressed",

  // Search
  SEARCH_QUERY_ENTERED: "search_query_entered",
  SEARCH_TAB_SWITCHED: "search_tab_switched",
  SEARCH_RECENT_PRESSED: "search_recent_pressed",
  SEARCH_RECENT_REMOVED: "search_recent_removed",
  SEARCH_RECENT_CLEARED: "search_recent_cleared",

  // Profile
  PROFILE_TAB_SWITCHED: "profile_tab_switched",
  PROFILE_SORT_SELECTED: "profile_sort_selected",
  PROFILE_VIEW_MODE_TOGGLED: "profile_view_mode_toggled",
  PROFILE_EDIT_PRESSED: "profile_edit_pressed",
  PROFILE_FOLLOW_COUNT_PRESSED: "profile_follow_count_pressed",
  PROFILE_COLLECTION_PRESSED: "profile_collection_pressed",
  PROFILE_ADD_COLLECTION_PRESSED: "profile_add_collection_pressed",
  PROFILE_COLLECTION_CREATED: "profile_collection_created",
  PROFILE_SCRAP_PRESSED: "profile_scrap_pressed",
  PROFILE_SETTING_PRESSED: "profile_setting_pressed",

  // Setting
  SETTING_PROFILE_PRESSED: "setting_profile_pressed",
  SETTING_ROUTINE_RESET_PRESSED: "setting_routine_reset_pressed",
  SETTING_NOTIFICATION_TOGGLED: "setting_notification_toggled",
  SETTING_PROFILE_PRIVATE_TOGGLED: "setting_profile_private_toggled",
  SETTING_BLOCKED_USERS_PRESSED: "setting_blocked_users_pressed",
  SETTING_INQUIRY_PRESSED: "setting_inquiry_pressed",
  SETTING_LOGOUT_PRESSED: "setting_logout_pressed",
  SETTING_DELETE_ACCOUNT_PRESSED: "setting_delete_account_pressed",

  // Notification
  NOTIFICATION_ITEM_PRESSED: "notification_item_pressed",
  NOTIFICATION_SETTING_PRESSED: "notification_setting_pressed",
} as const;

type EventProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

const API_KEY = import.meta.env.VITE_AMPLITUDE_API_KEY;
// Nothing is sent in development or when no key is configured.
const enabled = () =>
  !import.meta.env.DEV && !!API_KEY && typeof window !== "undefined";

type AmplitudeSdk = typeof import("@amplitude/analytics-browser");

// The SDK is loaded only in the browser, on first use, so it stays out of the
// server render graph and the initial bundle. Loading also runs `init`, so
// calls made before `initAnalytics` (child effects run before the root's) wait
// for it. Calls are chained on one promise and keep their order.
let sdk: Promise<AmplitudeSdk | null> | undefined;

const withSdk = (run: (amplitude: AmplitudeSdk) => void) => {
  if (!enabled() || !API_KEY) return;
  const key = API_KEY;
  sdk ??= import("@amplitude/analytics-browser")
    .then((amplitude) => {
      amplitude.init(key, {autocapture: false});
      return amplitude;
    })
    // Analytics must never break the app (e.g. the chunk is blocked).
    .catch(() => null);
  void sdk.then((amplitude) => amplitude && run(amplitude));
};

export const initAnalytics = () => withSdk(() => {});

export const track = (event: string, properties?: EventProperties) =>
  withSdk((amplitude) => amplitude.track(event, properties));

export const identifyUser = (userId: string) =>
  withSdk((amplitude) => amplitude.setUserId(userId));

export const resetUser = () => withSdk((amplitude) => amplitude.reset());
