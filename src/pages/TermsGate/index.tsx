import {Outlet, redirect} from "react-router";

import {flags} from "@/utils";

import type {Route} from "./+types/index";

// Every screen requires the current terms (EULA) to be accepted first.
export async function clientLoader({request}: Route.ClientLoaderArgs) {
  if (!flags.hasAcceptedTerms()) {
    const {pathname, search} = new URL(request.url);
    return redirect(`/terms?next=${encodeURIComponent(pathname + search)}`);
  }
  return null;
}

export default function TermsGate() {
  return <Outlet />;
}
