import {useEffect} from "react";

// Sets the browser UI color (<meta name="theme-color">) from a CSS token while
// the calling screen is mounted. Replaces RN SystemBars / StatusBar styling.
export const useThemeColor = (token: `--${string}`) => {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (!meta) return;
    const previous = meta.content;
    meta.content = getComputedStyle(document.documentElement)
      .getPropertyValue(token)
      .trim();
    return () => {
      meta.content = previous;
    };
  }, [token]);
};
