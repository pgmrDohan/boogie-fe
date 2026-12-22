import {redirect} from "react-router";

import {queryClient} from "@/api/queryClient";
import {getUserInfo, userKeys} from "@/api/user";
import {flags, session} from "@/utils";

// "/" only decides where to go. Same order as the RN InitializeScreen, minus
// the forced 3-second splash.
export async function clientLoader() {
  if (!flags.isOnboarded()) return redirect("/onboarding");
  if (!session.getAccessToken()) return redirect("/sign-in");

  try {
    const user = await queryClient.ensureQueryData({
      queryKey: userKeys.info,
      queryFn: getUserInfo,
    });
    return redirect(user.username ? "/home" : "/account-setting");
  } catch {
    return redirect("/sign-in");
  }
}

export default function Start() {
  return null;
}
