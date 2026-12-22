import lottie from "lottie-web";
import {useEffect, useRef, useState} from "react";

import {LottieConfetti} from "@/assets/lotties";
import {useStorage} from "@/hooks";
import {Events, storage, track} from "@/utils";

import styles from "./WelcomeModal.module.scss";

// Set by the account setting screen right after sign-up.
const GREETING_KEY = "isShowGreeting";

export const WelcomeModal = () => {
  const shouldGreet = useStorage(GREETING_KEY) === "true";
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confettiRef = useRef<HTMLDivElement>(null);

  // Show once, then clear the flag.
  useEffect(() => {
    if (!shouldGreet) return;
    setOpen(true);
    storage.set(GREETING_KEY, "false");
  }, [shouldGreet]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const container = confettiRef.current;
    if (!open || !container) return;
    const animation = lottie.loadAnimation({
      container,
      path: LottieConfetti,
      loop: true,
      autoplay: true,
      renderer: "svg",
    });
    return () => animation.destroy();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.overlay}
      aria-labelledby="welcome-title"
      onClose={() => setOpen(false)}
    >
      <div ref={confettiRef} className={styles.confetti} aria-hidden />
      <div className={styles.card}>
        <div className={styles.text}>
          <h2 id="welcome-title" className={styles.title}>
            🎉 부기에 오신걸 환영해요!
          </h2>
          <p className={styles.message}>
            글과 함께 즐거운 시간이 되기를 바라요.
          </p>
        </div>
        <button
          type="button"
          className={styles.confirm}
          onClick={() => {
            track(Events.HOME_WELCOME_MODAL_DISMISSED);
            setOpen(false);
          }}
        >
          확인
        </button>
      </div>
    </dialog>
  );
};
