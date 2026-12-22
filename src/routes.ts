import {type RouteConfig, index, layout, route} from "@react-router/dev/routes";

export default [
  route("terms", "pages/Terms/index.tsx"),
  layout("pages/TermsGate/index.tsx", [
    index("pages/Start/index.tsx"),
    route("onboarding", "pages/Onboarding/index.tsx"),
    route("sign-in", "pages/SignIn/index.tsx"),

    layout("pages/AuthGate/index.tsx", [
      route("account-setting", "pages/AccountSetting/index.tsx"),

      layout("pages/MainTabs/index.tsx", [
        route("home", "pages/Home/index.tsx"),
        route("feed", "pages/Feed/index.tsx"),
        route("flip", "pages/Flip/index.tsx"),
        route("profile", "pages/Profile/index.tsx"),
      ]),

      route("users/:profileId", "pages/Profile/index.tsx", {
        id: "user-profile",
      }),
      route("follows", "pages/FollowList/index.tsx"),
      route("viewer/:postId", "pages/Viewer/index.tsx"),
      route("search", "pages/Search/index.tsx"),
      route("notifications", "pages/Notifications/index.tsx"),
      route("report", "pages/Report/index.tsx"),
      route("today-inspiration", "pages/TodayInspiration/index.tsx"),

      route("profile/edit", "pages/ProfileEdit/index.tsx"),
      route("profile/pen-name", "pages/PenNameEdit/index.tsx"),
      route("profile/sentence", "pages/MySentenceEdit/index.tsx"),

      route("settings", "pages/Settings/index.tsx"),
      route("settings/weekly", "pages/AdjustWeekly/index.tsx"),
      route("settings/routine", "pages/RoutineReset/index.tsx"),
      route("settings/blocked-users", "pages/BlockedUsers/index.tsx"),
      route("settings/close-friends", "pages/CloseFriends/index.tsx"),

      route("scraps", "pages/Scrap/index.tsx"),
      route("scrapbooks/order", "pages/ScrapbookOrder/index.tsx"),
      route("scrapbooks/:scrapbookId", "pages/ScrapbookDetail/index.tsx"),
      route("scrapbooks/:scrapbookId/edit", "pages/ScrapbookEdit/index.tsx"),
      route("scrapbooks/:scrapbookId/add", "pages/ScrapbookAddText/index.tsx"),

      route("collections/order", "pages/CollectionOrder/index.tsx"),
      route("collections/new", "pages/CollectionEdit/index.tsx", {
        id: "collection-new",
      }),
      route("collections/:catalogId/edit", "pages/CollectionEdit/index.tsx"),
      route("collections/:catalogId/add", "pages/CollectionAddText/index.tsx"),

      route("write", "pages/Write/index.tsx"),
      route("write/cover", "pages/ArticleCover/index.tsx"),
      route("write/drafts", "pages/TempSaved/index.tsx"),
      route("write/catalog", "pages/SelectCatalog/index.tsx"),
      route("write/location", "pages/AddLocation/index.tsx"),
      route("write/content", "pages/AddContent/index.tsx"),
    ]),
  ]),
  route("*", "pages/NotFound/index.tsx"),
] satisfies RouteConfig;
