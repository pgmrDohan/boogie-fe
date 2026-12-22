import {Outlet, redirect} from "react-router";

import {session} from "@/utils";

// Screens below need a signed-in user.
export async function clientLoader() {
  if (!session.getAccessToken()) return redirect("/sign-in");
  return null;
}

export default function AuthGate() {
  return <Outlet />;
}
