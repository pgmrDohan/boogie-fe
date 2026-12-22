// Web replacements for the native Kakao / Google / Apple SDKs. Each returns the
// same {email, authId} the native SDKs produced, so the backend sees the same
// accounts.

const GOOGLE_SDK = "https://accounts.google.com/gsi/client";
const APPLE_SDK =
  "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
const KAKAO_AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
const KAKAO_TOKEN_URL = "https://kauth.kakao.com/oauth/token";
const KAKAO_USER_URL = "https://kapi.kakao.com/v2/user/me";
const KAKAO_STATE_KEY = "boogie:kakao-state";

const KAKAO_REST_API_KEY = import.meta.env.VITE_KAKAO_REST_API_KEY;
// The web client id the RN app configured for Google Sign-In.
const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "750180866558-t4qr6bug337l3b32upaglh4bhrg9ivch.apps.googleusercontent.com";
const APPLE_SERVICE_ID = import.meta.env.VITE_APPLE_SERVICE_ID;

// A provider without its keys is hidden instead of failing at runtime.
export const providers = {
  kakao: !!KAKAO_REST_API_KEY,
  google: true,
  apple: !!APPLE_SERVICE_ID,
};

export type SocialAuth = {email: string; authId: string; nickname?: string};

// Minimal typings for the parts of each SDK used here.
type KakaoUser = {id: number; kakao_account?: {email?: string}};

type GoogleButtonOptions = {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
  locale?: string;
  click_listener?: () => void;
};

type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: {credential: string}) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
};

type AppleSignInResponse = {
  authorization: {id_token: string; code: string};
  // Only present the first time a user authorizes the app.
  user?: {email?: string; name?: {firstName?: string; lastName?: string}};
};

type AppleIdApi = {
  auth: {
    init: (config: {
      clientId: string;
      scope: string;
      redirectURI: string;
      usePopup: boolean;
    }) => void;
    signIn: () => Promise<AppleSignInResponse>;
  };
};

declare global {
  interface Window {
    google?: {accounts: {id: GoogleIdApi}};
    AppleID?: AppleIdApi;
  }
}

const scripts = new Map<string, Promise<void>>();

const loadScript = (src: string) => {
  let promise = scripts.get(src);
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scripts.delete(src);
        script.remove();
        reject(new Error(`Failed to load ${src}`));
      };
      document.head.append(script);
    });
    scripts.set(src, promise);
  }
  return promise;
};

const redirectUri = () => `${window.location.origin}/sign-in`;

// JWT payloads are base64url-encoded UTF-8 JSON.
const decodeJwt = <T>(token: string): T => {
  const payload = (token.split(".")[1] ?? "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
};

type IdTokenClaims = {sub: string; email?: string};

// Kakao: plain OAuth redirects with the REST API key, no SDK. Send the user to
// Kakao's login page; it comes back to /sign-in?code=…&state=….
export const startKakaoSignIn = () => {
  // A random state, checked on return, so a forged callback is rejected.
  const state = crypto.randomUUID();
  sessionStorage.setItem(KAKAO_STATE_KEY, state);
  const url = new URL(KAKAO_AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: KAKAO_REST_API_KEY ?? "",
    redirect_uri: redirectUri(),
    response_type: "code",
    state,
  }).toString();
  window.location.assign(url);
};

// Exchange the returned code for a token, then read the Kakao user.
export const finishKakaoSignIn = async (
  code: string,
  state: string | null,
): Promise<SocialAuth | null> => {
  const expected = sessionStorage.getItem(KAKAO_STATE_KEY);
  sessionStorage.removeItem(KAKAO_STATE_KEY);
  if (!expected || state !== expected)
    throw new Error("Kakao sign-in state mismatch");

  const response = await fetch(KAKAO_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: KAKAO_REST_API_KEY ?? "",
      redirect_uri: redirectUri(),
      code,
    }),
  });
  if (!response.ok)
    throw new Error(`Kakao token exchange failed: ${response.status}`);
  const {access_token: accessToken} = (await response.json()) as {
    access_token: string;
  };

  const userResponse = await fetch(KAKAO_USER_URL, {
    headers: {Authorization: `Bearer ${accessToken}`},
  });
  if (!userResponse.ok)
    throw new Error(`Kakao user request failed: ${userResponse.status}`);
  const user = (await userResponse.json()) as KakaoUser;
  const email = user.kakao_account?.email;
  return email ? {email, authId: String(user.id)} : null;
};

// Google: Google Identity Services renders its own button and hands back an ID
// token; its `sub` is the same id the native SDK returned.
export const loadGoogle = async () => {
  await loadScript(GOOGLE_SDK);
  const id = window.google?.accounts.id;
  if (!id) throw new Error("Google Identity Services unavailable");
  return id;
};

export const renderGoogleButton = (
  id: GoogleIdApi,
  parent: HTMLElement,
  {
    onClick,
    onSignIn,
  }: {onClick: () => void; onSignIn: (auth: SocialAuth) => void},
) => {
  id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: ({credential}) => {
      const {sub, email} = decodeJwt<IdTokenClaims>(credential);
      if (email) onSignIn({email, authId: sub});
    },
  });
  id.renderButton(parent, {
    theme: "outline",
    size: "large",
    shape: "pill",
    text: "continue_with",
    logo_alignment: "center",
    locale: "ko",
    // GIS only accepts a pixel width (max 400).
    width: Math.min(parent.clientWidth, 400),
    click_listener: onClick,
  });
};

// Apple: Sign in with Apple JS in popup mode.
export const prepareAppleSignIn = async () => {
  await loadScript(APPLE_SDK);
  const apple = window.AppleID;
  if (!apple || !APPLE_SERVICE_ID)
    throw new Error("Sign in with Apple unavailable");
  apple.auth.init({
    clientId: APPLE_SERVICE_ID,
    scope: "name email",
    redirectURI: redirectUri(),
    usePopup: true,
  });
};

// Korean, Chinese and Japanese names put the family name first without a space.
const toNickname = (givenName = "", familyName = "") => {
  const given = givenName.trim();
  const family = familyName.trim();
  const familyFirst = /[가-힣一-龯ぁ-んァ-ン]/.test(given + family);
  const parts = familyFirst ? [family, given] : [given, family];
  return parts
    .filter(Boolean)
    .join(familyFirst ? "" : " ")
    .slice(0, 8);
};

// Call straight from the click handler (after prepareAppleSignIn resolved) so
// the browser allows the popup.
export const signInWithApple = async (): Promise<SocialAuth | null> => {
  const apple = window.AppleID;
  if (!apple) return null;
  const {authorization, user} = await apple.auth.signIn();
  const {sub, email} = decodeJwt<IdTokenClaims>(authorization.id_token);
  if (!email) return null;
  return {
    email,
    authId: sub,
    nickname: toNickname(user?.name?.firstName, user?.name?.lastName),
  };
};
