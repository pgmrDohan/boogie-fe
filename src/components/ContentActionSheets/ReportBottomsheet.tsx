import {BottomSheet} from "@/components/BottomSheet";

import {SheetHeader} from "./SheetHeader";
import type {ContentSheetProps} from "./types";

import styles from "./ReportBottomsheet.module.scss";

const REPORT_REASONS = [
  "스팸",
  "개인정보 노출 및 도용",
  "불법 또는 범죄",
  "음란성, 선전성 혹은 폭력성",
  "거짓정보",
  "혐오 발언 또는 상징",
  "저작권 침해",
] as const;

type ReportBottomsheetProps = ContentSheetProps & {
  // Called with the Korean reason label. The caller submits the report and
  // closes the sheet.
  onSelectReason?: (reason: string) => void;
  // Disables the reasons while the report is being sent.
  isSubmitting?: boolean;
};

export const ReportBottomsheet = ({
  open,
  onClose,
  onSelectReason,
  isSubmitting = false,
}: ReportBottomsheetProps) => (
  <BottomSheet open={open} onClose={onClose} aria-label="신고하기">
    <SheetHeader title="신고하기" onClose={onClose} />
    <p className={styles.description}>
      이 컨텐츠가 어떤 점이 부적절한지 알려주세요.
      <br />
      검토 후 Boogie에서 조치를 취하겠습니다.
    </p>
    <ul className={styles.list}>
      {REPORT_REASONS.map((reason) => (
        <li key={reason}>
          <button
            type="button"
            className={styles.reason}
            disabled={isSubmitting}
            onClick={() => onSelectReason?.(reason)}
          >
            {reason}
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);
