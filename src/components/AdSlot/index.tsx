import {useEffect, useRef} from "react";

import styles from "./index.module.scss";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT;
const SCRIPT_ID = "adsbygoogle-js";

const loadScript = () => {
  if (!CLIENT || document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
  document.head.append(script);
};

type AdSlotProps = {slot?: string; className?: string};

// An AdSense unit (replaces the RN AdMob ads). Renders nothing until the
// AdSense client and slot ids are configured.
export const AdSlot = ({slot, className}: AdSlotProps) => {
  const pushed = useRef(false);

  useEffect(() => {
    if (!CLIENT || !slot || pushed.current) return;
    loadScript();
    pushed.current = true;
    (window.adsbygoogle ??= []).push({});
  }, [slot]);

  if (!CLIENT || !slot) return null;

  return (
    <ins
      className={`adsbygoogle ${styles.ad} ${className ?? ""}`}
      data-ad-client={CLIENT}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
};
