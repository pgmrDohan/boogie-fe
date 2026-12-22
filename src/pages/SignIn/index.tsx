import {useQueryClient} from "@tanstack/react-query";
import {useEffect, useEffectEvent, useRef, useState} from "react";
import {Link, useNavigate, useSearchParams} from "react-router";

import {isHttpError} from "@/api/client";
import {
  type AuthTokenResponse,
  getUserInfo,
  useSignInMutation,
  useSignUpMutation,
  userKeys,
} from "@/api/user";
import {IconApple, IconCouchMark, IconKakao} from "@/assets/icons";
import {ImageSignInLogo} from "@/assets/images";
import {Events, identifyUser, session, track} from "@/utils";

import styles from "./index.module.scss";
import {
  finishKakaoSignIn,
  loadGoogle,
  prepareAppleSignIn,
  providers,
  renderGoogleButton,
  signInWithApple,
  type SocialAuth,
  startKakaoSignIn,
} from "./social";

// On 403 (no account yet) the server puts the email to sign up with in `error`.
const signUpEmail = (data: unknown) =>
  data &&
  typeof data === "object" &&
  "error" in data &&
  typeof data.error === "string"
    ? data.error
    : undefined;

const accountSettingUrl = (nickname?: string) =>
  nickname
    ? `/account-setting?${new URLSearchParams({nickname})}`
    : "/account-setting";

export default function SignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const {mutate: signIn, isPending: isSigningIn} = useSignInMutation();
  const {mutate: signUp, isPending: isSigningUp} = useSignUpMutation();
  const [isExchanging, setIsExchanging] = useState(false);
  const [isAppleReady, setIsAppleReady] = useState(false);
  const googleRef = useRef<HTMLDivElement>(null);
  const isBusy = isSigningIn || isSigningUp || isExchanging;

  const complete = async (data: AuthTokenResponse, nickname?: string) => {
    queryClient.clear();
    session.save(data);
    identifyUser(data.userId);
    track(Events.SIGN_IN_COMPLETED, {success: true});
    const user = await queryClient
      .fetchQuery({queryKey: userKeys.info, queryFn: getUserInfo})
      .catch(() => null);
    navigate(user?.username ? "/home" : accountSettingUrl(nickname), {
      replace: true,
    });
  };

  // Sign in; a 403 means there is no account yet, so sign up instead.
  const authenticate = ({email, authId, nickname}: SocialAuth) => {
    signIn(
      {email, authId},
      {
        onSuccess: (data) => void complete(data, nickname),
        onError: (error) => {
          if (!isHttpError(error, 403)) return;
          signUp(
            {email: signUpEmail(error.data) ?? email, authId},
            {onSuccess: (data) => void complete(data, nickname)},
          );
        },
      },
    );
  };

  const onSocialAuth = useEffectEvent((auth: SocialAuth | null) => {
    if (auth) authenticate(auth);
  });

  // Kakao redirects back to /sign-in?code=…&state=… (or ?error=… when
  // cancelled).
  const kakaoCode = params.get("code");
  const kakaoState = params.get("state");
  const isKakaoReturn = kakaoCode !== null || params.has("error");
  const kakaoHandled = useRef(false);
  const handleKakaoReturn = useEffectEvent((code: string | null) => {
    if (kakaoHandled.current) return;
    kakaoHandled.current = true;
    setParams({}, {replace: true});
    if (!code) return;
    setIsExchanging(true);
    finishKakaoSignIn(code, kakaoState)
      .then((auth) => onSocialAuth(auth))
      .catch(() => {})
      .finally(() => setIsExchanging(false));
  });

  useEffect(() => {
    if (isKakaoReturn) handleKakaoReturn(kakaoCode);
  }, [isKakaoReturn, kakaoCode]);

  useEffect(() => {
    const parent = googleRef.current;
    if (!parent) return;
    let active = true;
    loadGoogle()
      .then((id) => {
        if (!active) return;
        renderGoogleButton(id, parent, {
          onClick: () => track(Events.SIGN_IN_INITIATED, {provider: "google"}),
          onSignIn: (auth) => onSocialAuth(auth),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      parent.replaceChildren();
    };
  }, []);

  useEffect(() => {
    if (!providers.apple) return;
    prepareAppleSignIn()
      .then(() => setIsAppleReady(true))
      .catch(() => {});
  }, []);

  const handleKakao = () => {
    track(Events.SIGN_IN_INITIATED, {provider: "kakao"});
    startKakaoSignIn();
  };

  const handleApple = () => {
    track(Events.SIGN_IN_INITIATED, {provider: "apple"});
    // Failures (e.g. the popup was closed) are ignored, as in the app.
    signInWithApple()
      .then((auth) => auth && authenticate(auth))
      .catch(() => {});
  };

  return (
    <main className={styles.container} aria-busy={isBusy}>
      <div className={styles.top}>
        <h1>
          <img className={styles.logo} src={ImageSignInLogo} alt="Boogie" />
        </h1>
        <p className={styles.title}>
          글로 써 즐거워지는 삶, Boogie를 시작해보세요!
        </p>
      </div>

      <div className={styles.bottom}>
        <div className={styles.actions}>
          <p className={styles.bubble}>
            <IconCouchMark className={styles.bubbleShape} aria-hidden />
            <span className={styles.bubbleText}>👇 3초안에 가입해요</span>
          </p>
          <div className={styles.buttons}>
            {providers.kakao && (
              <button
                type="button"
                className={styles.kakao}
                disabled={isBusy}
                onClick={handleKakao}
              >
                <IconKakao className={styles.icon} aria-hidden />
                카카오로 계속하기
              </button>
            )}
            {providers.apple && (
              <button
                type="button"
                className={styles.apple}
                disabled={isBusy || !isAppleReady}
                onClick={handleApple}
              >
                <IconApple className={styles.icon} aria-hidden />
                Apple로 계속하기
              </button>
            )}
            {/* Google Identity Services renders its own button here. */}
            <div ref={googleRef} className={styles.google} />
          </div>
        </div>

        <p className={styles.agreement}>
          진행 시{" "}
          <Link to="/terms?review=1" className={styles.underline}>
            약관
          </Link>{" "}
          및 <span className={styles.underline}>개인정보 보호정책</span>에
          동의합니다
        </p>
      </div>
    </main>
  );
}
