// Sheets shared by the Viewer and Flip screens for acting on a text:
// the ⋯ menu, reporting, saving to a scrapbook and comments.
// Each one is a controlled <BottomSheet>: pass `open` and `onClose`.
export {CommentBottomsheet} from "./CommentBottomsheet";
export {MenuBottomsheet} from "./MenuBottomsheet";
export {ReportBottomsheet} from "./ReportBottomsheet";
export {ScrapBottomsheet} from "./ScrapBottomsheet";
export type {
  ContentBottomSheetId,
  ContentMenuAction,
  ContentSheetProps,
} from "./types";
