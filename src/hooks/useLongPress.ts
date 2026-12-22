import {type MouseEvent, type PointerEvent, useEffect, useRef} from "react";

// Same hold time as RN's onLongPress.
const HOLD_MS = 500;

// Fires `onLongPress` after a press is held still. A scroll cancels the
// pointer (pointercancel), so it never fires mid-scroll. The click that ends a
// long press is swallowed so the link does not open. Right-click also counts.
export const useLongPress = (onLongPress?: () => void) => {
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!onLongPress) return {};

  const cancel = () => window.clearTimeout(timer.current);

  return {
    onPointerDown: (event: PointerEvent) => {
      fired.current = false;
      if (event.button !== 0) return;
      cancel();
      timer.current = window.setTimeout(() => {
        fired.current = true;
        onLongPress();
      }, HOLD_MS);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      if (!fired.current) {
        cancel();
        fired.current = true;
        onLongPress();
      }
    },
    onClickCapture: (event: MouseEvent) => {
      if (!fired.current) return;
      fired.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
};
