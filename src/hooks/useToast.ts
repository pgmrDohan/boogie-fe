import {useEffect, useRef, useState} from "react";

// Shows one message at a time and hides it after `duration` ms.
export const useToast = (duration = 2000) => {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const showToast = (next: string) => {
    window.clearTimeout(timer.current);
    setMessage(next);
    timer.current = window.setTimeout(() => setMessage(null), duration);
  };

  return {message, showToast};
};
