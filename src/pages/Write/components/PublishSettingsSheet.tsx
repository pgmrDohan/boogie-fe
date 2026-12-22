import {type ComponentType, type SVGProps, useState} from "react";
import {Link} from "react-router";

import {
  IconCheck,
  IconGlobal,
  IconHide,
  IconLock,
  IconRight,
  IconUsers,
  IconX,
} from "@/assets/icons";
import {BottomSheet, Toggle} from "@/components";

import styles from "./PublishSettingsSheet.module.scss";

const EXPOSURE_OPTIONS: {
  value: number;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  {value: 3, label: "전체", Icon: IconGlobal},
  {value: 2, label: "친구", Icon: IconUsers},
  {value: 1, label: "익명", Icon: IconLock},
  {value: 0, label: "나만 보기", Icon: IconHide},
];

type PublishSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  catalogName: string;
  exposure: number;
  onExposureChange: (exposure: number) => void;
  allowComment: boolean;
  onAllowCommentChange: (value: boolean) => void;
  allowSearch: boolean;
  onAllowSearchChange: (value: boolean) => void;
};

// "발행 설정" sheet of the write page.
export const PublishSettingsSheet = ({
  open,
  onClose,
  catalogName,
  exposure,
  onExposureChange,
  allowComment,
  onAllowCommentChange,
  allowSearch,
  onAllowSearchChange,
}: PublishSettingsSheetProps) => {
  // RN kept this as local UI state only; it is not persisted anywhere.
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  return (
    <BottomSheet open={open} onClose={onClose} title="발행 설정">
      <button
        type="button"
        className={styles.close}
        aria-label="닫기"
        onClick={onClose}
      >
        <IconX />
      </button>
      <div className={styles.body}>
        <div className={styles.listRow}>
          <h3 className={styles.label}>목록</h3>
          <Link
            to="/write/catalog"
            className={styles.catalogLink}
            onClick={onClose}
          >
            {catalogName}
            <IconRight className={styles.chevron} />
          </Link>
        </div>

        <section className={styles.exposure}>
          <div className={styles.labelRow}>
            <h3 className={styles.label}>공개 설정</h3>
            <p className={styles.description}>펠로우에게만 보여요</p>
          </div>
          <div
            className={styles.segments}
            role="radiogroup"
            aria-label="공개 설정"
          >
            {EXPOSURE_OPTIONS.map(({value, label, Icon}) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={exposure === value}
                className={styles.segment}
                onClick={() => onExposureChange(value)}
              >
                <Icon className={styles.segmentIcon} />
                {label}
              </button>
            ))}
          </div>
        </section>

        <div className={styles.switches}>
          <div className={styles.switchRow}>
            <div className={styles.labelRow}>
              <span className={styles.switchTitle}>댓글 허용</span>
              <span className={styles.description}>댓글을 받을 수 있어요</span>
            </div>
            <Toggle
              value={allowComment}
              onValueChange={onAllowCommentChange}
              label="댓글 허용"
            />
          </div>
          <div className={styles.switchRow}>
            <div className={styles.labelRow}>
              <span className={styles.switchTitle}>검색 허용</span>
              <span className={styles.description}>검색 시 글이 나와요</span>
            </div>
            <Toggle
              value={allowSearch}
              onValueChange={onAllowSearchChange}
              label="검색 허용"
            />
          </div>
        </div>

        <button
          type="button"
          className={styles.defaultButton}
          aria-pressed={saveAsDefault}
          onClick={() => setSaveAsDefault((previous) => !previous)}
        >
          <IconCheck className={styles.checkIcon} />이 설정을 기본값으로 저장
        </button>
      </div>
    </BottomSheet>
  );
};
