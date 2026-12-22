import "the-new-css-reset/css/reset.css";
import "@/styles/colors.scss";
import "@/styles/spacings.scss";
import "@/styles/fonts.scss";
import "@/styles/typo.scss";
import "@/styles/tokens.scss";
import "@/styles/base.scss";

import {QueryClientProvider} from "@tanstack/react-query";
import {useEffect} from "react";

import {queryClient} from "@/api/queryClient";
import {PretendardRegular} from "@/assets/fonts";
import {DialogProvider, Layout as AppLayout} from "@/components";
import NotFound from "@/pages/NotFound";
import {initAnalytics} from "@/utils";

import type {Route} from "./+types/root";

export {Document as Layout} from "./index";

export const meta: Route.MetaFunction = () => [
  {title: "Boogie"},
  {name: "description", content: "글로 써 즐거워지는 삶, Boogie"},
];

export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    href: PretendardRegular,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
];

export default function App() {
  useEffect(initAnalytics, []);

  return (
    <QueryClientProvider client={queryClient}>
      <DialogProvider>
        <AppLayout />
      </DialogProvider>
    </QueryClientProvider>
  );
}

export function HydrateFallback() {
  return null;
}

export function ErrorBoundary() {
  return <NotFound />;
}
