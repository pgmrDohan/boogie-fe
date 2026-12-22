import type {ComponentType, SVGProps} from "react";

// The content sheets a screen can show. Screens keep one
// `ContentBottomSheetId | null` state and pass `open={sheet === "menu"}` etc.
export type ContentBottomSheetId = "report" | "menu" | "scrap" | "comment";

// One row of <MenuBottomsheet>.
export type ContentMenuAction = {
  key: string;
  label: string;
  onPress: () => void;
  // An icon from "@/assets/icons"; it is drawn with currentColor.
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  // Draws the row in the alert color (delete, report).
  destructive?: boolean;
};

// Every content sheet is a controlled <BottomSheet>.
// `onClose` fires for the close button, Esc, a backdrop tap, and also after
// `open` turns false (the native dialog "close" event). Keep it idempotent,
// e.g. `setSheet((current) => (current === "menu" ? null : current))`, so a
// sheet that closes because another one opened does not close the new one.
export type ContentSheetProps = {open: boolean; onClose: () => void};
