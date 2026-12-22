import {
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
} from "react";

import {articleStyles} from "@/components";
import {sanitizeArticleHtml} from "@/utils";

import styles from "./ArticleEditor.module.scss";
import {
  type BlockTag,
  EMPTY_FORMATS,
  type EditorFont,
  type EditorFormats,
  getEditorRange,
  getFormats,
  insertImage,
  insertPlainText,
  loadContent,
  normalizeContent,
  selectRange,
  serializeContent,
  setBlockType,
  setFont,
  showsPlaceholder,
  splitBlock,
  toggleBlockquote,
  toggleMark,
  ZWSP,
} from "./editorCommands";

export type ArticleEditorHandle = {
  getHTML: () => string;
  getText: () => string;
  setHTML: (html: string) => void;
  focus: () => void;
  blur: () => void;
  toggleBold: () => void;
  toggleItalic: () => void;
  setBlockType: (tag: BlockTag) => void;
  setFont: (font: EditorFont | null) => void;
  toggleBlockquote: () => void;
  insertImage: (src: string) => void;
};

export type ArticleEditorValue = {html: string; text: string};

type ArticleEditorProps = {
  ref?: Ref<ArticleEditorHandle>;
  // Read once on mount; later content changes go through setHTML.
  initialHtml?: string;
  placeholder: string;
  onChange?: (value: ArticleEditorValue) => void;
  onFormatsChange?: (formats: EditorFormats) => void;
  onFocusChange?: (focused: boolean) => void;
  className?: string;
};

const sameFormats = (a: EditorFormats, b: EditorFormats) =>
  a.bold === b.bold &&
  a.italic === b.italic &&
  a.font === b.font &&
  a.h1 === b.h1 &&
  a.h2 === b.h2 &&
  a.quote === b.quote;

// Native rich-text editor on a contentEditable element. Commands live in
// editorCommands.ts; reading the content is synchronous.
export const ArticleEditor = ({
  ref,
  initialHtml = "",
  placeholder,
  onChange,
  onFormatsChange,
  onFocusChange,
  className,
}: ArticleEditorProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  // Last selection inside the editor, restored when a toolbar action (or the
  // image picker) took focus away.
  const lastRange = useRef<Range | null>(null);
  const formats = useRef<EditorFormats>(EMPTY_FORMATS);
  const composing = useRef(false);

  const getHTML = () =>
    rootRef.current
      ? sanitizeArticleHtml(serializeContent(rootRef.current))
      : "";
  const getText = () => (rootRef.current?.innerText ?? "").replaceAll(ZWSP, "");

  const syncFormats = useEffectEvent(() => {
    const root = rootRef.current;
    if (!root) return;
    const next = getFormats(root);
    if (sameFormats(next, formats.current)) return;
    formats.current = next;
    onFormatsChange?.(next);
  });

  const updatePlaceholder = (root: HTMLElement) =>
    root.toggleAttribute("data-empty", showsPlaceholder(root));

  const afterChange = useEffectEvent(() => {
    const root = rootRef.current;
    if (!root) return;
    updatePlaceholder(root);
    onChange?.({html: getHTML(), text: getText()});
    syncFormats();
  });

  const load = useEffectEvent((html: string) => {
    const root = rootRef.current;
    if (!root) return;
    loadContent(root, sanitizeArticleHtml(html));
    updatePlaceholder(root);
  });

  // A format pressed mid-composition (Korean IME) would otherwise also take
  // the syllable being composed. Blurring commits the composition; the caret
  // then goes back to the end of the committed text, so the format applies
  // from the next keystroke only.
  const commitComposition = (root: HTMLElement) => {
    if (!composing.current) return;
    const range = getEditorRange(root)?.cloneRange() ?? null;
    root.blur();
    composing.current = false;
    root.focus({preventScroll: true});
    const caret = getEditorRange(root)?.cloneRange() ?? range;
    if (!caret || !root.contains(caret.endContainer)) return;
    caret.collapse(false);
    selectRange(caret);
  };

  // Runs a command against the editor, putting the caret back first when the
  // selection left the editor.
  const run = (command: (root: HTMLElement) => void) => {
    const root = rootRef.current;
    if (!root) return;
    commitComposition(root);
    if (!getEditorRange(root)) {
      root.focus({preventScroll: true});
      if (
        lastRange.current &&
        root.contains(lastRange.current.commonAncestorContainer)
      ) {
        selectRange(lastRange.current);
      }
    }
    if (!getEditorRange(root)) return;
    command(root);
    afterChange();
  };

  useImperativeHandle(ref, () => ({
    getHTML,
    getText,
    setHTML: (html) => {
      load(html);
      afterChange();
    },
    focus: () => rootRef.current?.focus(),
    blur: () => rootRef.current?.blur(),
    toggleBold: () => run((root) => toggleMark(root, "strong")),
    toggleItalic: () => run((root) => toggleMark(root, "em")),
    setBlockType: (tag) => run((root) => setBlockType(root, tag)),
    setFont: (font) => run((root) => setFont(root, font)),
    toggleBlockquote: () => run(toggleBlockquote),
    insertImage: (src) => run((root) => insertImage(root, src)),
  }));

  // initialHtml is read once, on mount.
  const initialHtmlRef = useRef(initialHtml);
  useEffect(() => {
    load(initialHtmlRef.current);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const handleSelectionChange = () => {
      const range = getEditorRange(root);
      if (!range) return;
      lastRange.current = range.cloneRange();
      syncFormats();
    };

    // Native beforeinput (React's onBeforeInput is a keypress polyfill without
    // inputType).
    const handleBeforeInput = (event: InputEvent) => {
      switch (event.inputType) {
        case "insertParagraph":
          event.preventDefault();
          splitBlock(root);
          afterChange();
          break;
        case "formatBold":
          event.preventDefault();
          toggleMark(root, "strong");
          afterChange();
          break;
        case "formatItalic":
          event.preventDefault();
          toggleMark(root, "em");
          afterChange();
          break;
        case "insertFromDrop":
        case "formatUnderline":
        case "formatStrikeThrough":
          event.preventDefault();
          break;
      }
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    root.addEventListener("beforeinput", handleBeforeInput);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      root.removeEventListener("beforeinput", handleBeforeInput);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={[articleStyles.article, styles.editor, className]
        .filter(Boolean)
        .join(" ")}
      contentEditable
      role="textbox"
      aria-multiline="true"
      aria-label={placeholder}
      data-placeholder={placeholder}
      onInput={() => {
        const root = rootRef.current;
        if (!root) return;
        // The placeholder hides with the first composed character; the rest
        // waits until the composition ends.
        updatePlaceholder(root);
        if (composing.current) return;
        normalizeContent(root);
        afterChange();
      }}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
        const root = rootRef.current;
        if (!root) return;
        normalizeContent(root);
        afterChange();
      }}
      onPaste={(event) => {
        event.preventDefault();
        const root = rootRef.current;
        if (!root) return;
        insertPlainText(root, event.clipboardData.getData("text/plain"));
        afterChange();
      }}
      onFocus={() => onFocusChange?.(true)}
      onBlur={() => onFocusChange?.(false)}
    />
  );
};
