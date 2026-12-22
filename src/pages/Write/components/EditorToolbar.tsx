import {useState} from "react";
import {Link} from "react-router";

import {
  IconAddPhoto,
  IconAlphabet,
  IconBold,
  IconBoxPlus,
  IconFolder,
  IconItalic,
  IconKeyboardDown,
  IconLeft,
  IconLocation,
  IconQuotation,
} from "@/assets/icons";

import type {BlockTag, EditorFont, EditorFormats} from "./editorCommands";
import styles from "./EditorToolbar.module.scss";

type EditorToolbarProps = {
  // The formatting toolbar shows while the editor is focused (keyboard up);
  // otherwise the collapsed attachment toolbar.
  focused: boolean;
  formats: EditorFormats;
  onPickImage: () => void;
  onBold: () => void;
  onItalic: () => void;
  onBlockType: (tag: BlockTag) => void;
  onFont: (font: EditorFont | null) => void;
  onQuote: () => void;
  onTempSave: () => void;
  onDismissKeyboard: () => void;
};

type Option<T> = {value: T; label: string};

const BLOCK_OPTIONS: Option<BlockTag>[] = [
  {value: "h1", label: "머리말"},
  {value: "h2", label: "부머리말"},
  {value: "p", label: "본문"},
];

const FONT_OPTIONS: Option<EditorFont | null>[] = [
  {value: null, label: "기본 서체"},
  {value: "myeongjo", label: "명조"},
  {value: "handwriting", label: "손글씨"},
];

// A second-depth panel that covers the format row: a back button and a list
// of options, the current one highlighted.
const OptionPanel = <T,>({
  label,
  options,
  current,
  onSelect,
  onBack,
}: {
  label: string;
  options: Option<T>[];
  current: T | undefined;
  onSelect: (value: T) => void;
  onBack: () => void;
}) => (
  <div
    className={`${styles.row} ${styles.subRow}`}
    role="group"
    aria-label={label}
  >
    <div className={styles.group}>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="뒤로"
        onClick={onBack}
      >
        <IconLeft className={styles.backIcon} />
      </button>
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          className={styles.textButton}
          aria-pressed={option.value === current}
          onClick={() => onSelect(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

export const EditorToolbar = ({
  focused,
  formats,
  onPickImage,
  onBold,
  onItalic,
  onBlockType,
  onFont,
  onQuote,
  onTempSave,
  onDismissKeyboard,
}: EditorToolbarProps) => {
  const [showSecondRow, setShowSecondRow] = useState(false);
  // A second-depth panel shown in place of the format row.
  const [panel, setPanel] = useState<"block" | "font" | null>(null);

  const currentBlock: BlockTag = formats.h1 ? "h1" : formats.h2 ? "h2" : "p";
  const currentFont = formats.font === "mixed" ? undefined : formats.font;
  if (!focused) {
    return (
      <nav
        className={`${styles.toolbar} ${styles.collapsed}`}
        aria-label="글 도구"
      >
        <Link
          to="/write/content"
          className={styles.attachment}
          aria-label="글감 추가"
        >
          <IconBoxPlus className={styles.boxPlusIcon} />
        </Link>
        <Link
          to="/write/location"
          className={styles.attachment}
          aria-label="장소 추가"
        >
          <IconLocation className={styles.attachmentIcon} />
        </Link>
        <Link
          to="/write/drafts"
          className={styles.attachment}
          aria-label="임시저장글"
        >
          <IconFolder className={styles.attachmentIcon} />
        </Link>
      </nav>
    );
  }

  return (
    // Pressing a toolbar button must not move focus (and the caret) out of the
    // editor.
    <div
      className={styles.toolbar}
      role="toolbar"
      aria-label="서식"
      onMouseDown={(event) => event.preventDefault()}
    >
      {showSecondRow && panel === null && (
        <div className={`${styles.row} ${styles.subRow}`}>
          <div className={styles.group}>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => setPanel("block")}
            >
              본문
            </button>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => setPanel("font")}
            >
              기본서체
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="굵게"
              aria-pressed={formats.bold}
              onClick={onBold}
            >
              <IconBold className={styles.markIcon} />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="기울임"
              aria-pressed={formats.italic}
              onClick={onItalic}
            >
              <IconItalic className={styles.markIcon} />
            </button>
          </div>
        </div>
      )}
      {showSecondRow && panel === "block" && (
        <OptionPanel
          label="문단 스타일"
          options={BLOCK_OPTIONS}
          current={currentBlock}
          onSelect={onBlockType}
          onBack={() => setPanel(null)}
        />
      )}
      {showSecondRow && panel === "font" && (
        <OptionPanel
          label="서체"
          options={FONT_OPTIONS}
          current={currentFont}
          onSelect={onFont}
          onBack={() => setPanel(null)}
        />
      )}
      <div className={styles.row}>
        <div className={styles.group}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="사진 추가"
            onClick={onPickImage}
          >
            <IconAddPhoto className={styles.icon} />
          </button>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.alphabet}`}
            aria-label="글자 서식"
            aria-pressed={showSecondRow}
            onClick={() => {
              setShowSecondRow((previous) => !previous);
              setPanel(null);
            }}
          >
            <IconAlphabet className={styles.icon} />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="인용"
            aria-pressed={formats.quote}
            onClick={onQuote}
          >
            <IconQuotation className={styles.icon} />
          </button>
        </div>
        <div className={styles.group}>
          <button
            type="button"
            className={styles.tempSave}
            onClick={onTempSave}
          >
            임시저장
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="키보드 내리기"
            onClick={onDismissKeyboard}
          >
            <IconKeyboardDown className={styles.keyboardIcon} />
          </button>
        </div>
      </div>
    </div>
  );
};
