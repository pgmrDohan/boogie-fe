import {type PointerEvent, type ReactNode, useEffect, useRef} from "react";

import styles from "./index.module.scss";

type BottomSheetProps = {
  "open": boolean;
  "onClose": () => void;
  "children": ReactNode;
  "title"?: string;
  // Accessible name for sheets that draw their own title instead of `title`.
  "aria-label"?: string;
  // "dark" matches the Flip screen.
  "tone"?: "light" | "dark";
  "className"?: string;
};

// Dragging the handle down past this share of the sheet's height, or flicking
// it down faster than this (px/ms), closes the sheet; otherwise it springs back.
const CLOSE_DISTANCE_RATIO = 0.25;
const CLOSE_VELOCITY = 0.5;
// Dragging up is resisted: the sheet moves this share of the pointer travel.
const OVERDRAG_RATIO = 0.2;

type Drag = {
  pointerId: number;
  startY: number;
  lastY: number;
  lastTime: number;
  velocity: number;
};

// A modal sheet built on <dialog>: focus trapping, Esc to close, top-layer
// stacking and the backdrop all come from the platform. The handle can be
// dragged to pull the sheet down and close it.
export const BottomSheet = ({
  open,
  onClose,
  children,
  title,
  "aria-label": ariaLabel,
  tone = "light",
  className,
}: BottomSheetProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<Drag | null>(null);

  // The drag offset is written straight to a CSS variable so following the
  // pointer does not re-render the sheet's content.
  const setDragOffset = (offset: number | null) => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.toggleAttribute("data-dragging", offset !== null);
    if (offset === null) dialog.style.removeProperty("--sheet-drag");
    else dialog.style.setProperty("--sheet-drag", `${offset}px`);
  };

  const offsetOf = (clientY: number, startY: number) => {
    const distance = clientY - startY;
    return distance > 0 ? distance : distance * OVERDRAG_RATIO;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
    };
    setDragOffset(0);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0)
      current.velocity = (event.clientY - current.lastY) / elapsed;
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    setDragOffset(offsetOf(event.clientY, current.startY));
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    const offset = offsetOf(event.clientY, current.startY);
    const height = ref.current?.offsetHeight ?? 0;
    const shouldClose =
      event.type === "pointerup" &&
      offset > 0 &&
      (offset > height * CLOSE_DISTANCE_RATIO ||
        current.velocity > CLOSE_VELOCITY);
    // Clearing the offset turns the transition back on: the sheet either
    // slides back up or, once closed, slides out from where it was dropped.
    setDragOffset(null);
    if (shouldClose) onClose();
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={[styles.sheet, tone === "dark" && styles.dark, className]
        .filter(Boolean)
        .join(" ")}
      aria-label={ariaLabel ?? title}
      onClose={onClose}
      onClick={(event) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={styles.grabber}
        aria-hidden
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className={styles.handle} />
      </div>
      {title && <h2 className={styles.title}>{title}</h2>}
      {open && children}
    </dialog>
  );
};
