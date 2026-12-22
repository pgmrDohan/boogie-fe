// DOM commands for the native article editor (ArticleEditor).
//
// The document model is the HTML the old TipTap editor produced, so saved
// articles load and round-trip unchanged:
//   root > p | h1 | h2 | blockquote > (p | h1 | h2) | img
//   inside text blocks: text, <strong>, <em>, <span data-font>, <br>
//
// Everything is done with the Selection/Range APIs and plain DOM operations;
// document.execCommand is deprecated and not used.

// Typefaces besides the default one, stored as <span data-font="...">.
export const EDITOR_FONTS = ["myeongjo", "handwriting"] as const;
export type EditorFont = (typeof EDITOR_FONTS)[number];

export type EditorFormats = {
  bold: boolean;
  italic: boolean;
  // null is the default typeface; "mixed" when the selection spans several.
  font: EditorFont | null | "mixed";
  h1: boolean;
  h2: boolean;
  quote: boolean;
};

export const EMPTY_FORMATS: EditorFormats = {
  bold: false,
  italic: false,
  font: null,
  h1: false,
  h2: false,
  quote: false,
};

type MarkTag = "strong" | "em";
export type BlockTag = "p" | "h1" | "h2";

const TEXT_BLOCKS = new Set(["P", "H1", "H2", "H3"]);
const ROOT_BLOCKS = new Set([...TEXT_BLOCKS, "BLOCKQUOTE", "IMG"]);
const MARK_TAGS: Record<MarkTag, readonly string[]> = {
  strong: ["STRONG", "B"],
  em: ["EM", "I"],
};

const FONT_SELECTOR = EDITOR_FONTS.map(
  (font) => `span[data-font="${font}"]`,
).join(", ");
// Every inline formatting element: emptied ones are dropped.
const INLINE_SELECTOR = `strong, em, ${FONT_SELECTOR}`;

// A zero-width space holds the caret inside an empty mark after a format is
// changed with a collapsed selection, so the next typed characters (IME
// composition included) land inside it. It is stripped on save.
export const ZWSP = "​";

const isElement = (node: Node | null): node is HTMLElement =>
  node?.nodeType === Node.ELEMENT_NODE;
const isText = (node: Node | null): node is Text =>
  node?.nodeType === Node.TEXT_NODE;
const isFontSpan = (node: Node | null): node is HTMLElement =>
  isElement(node) && node.matches(FONT_SELECTOR);

const createBlock = (tag: string) => {
  const block = document.createElement(tag);
  block.append(document.createElement("br"));
  return block;
};

// ----- selection ------------------------------------------------------------

export const getEditorRange = (root: HTMLElement): Range | null => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return root.contains(range.commonAncestorContainer) ? range : null;
};

export const selectRange = (range: Range) => {
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
};

const collapseAt = (node: Node, offset: number) => {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  selectRange(range);
};

export const placeCaretAtEnd = (root: HTMLElement) => {
  const range = document.createRange();
  const last = root.lastElementChild;
  if (last && TEXT_BLOCKS.has(last.tagName)) range.selectNodeContents(last);
  else range.selectNodeContents(root);
  range.collapse(false);
  selectRange(range);
};

const nodeLength = (node: Node) =>
  isText(node) ? node.length : node.childNodes.length;

type SavedSelection = {sc: Node; so: number; ec: Node; eo: number};

// Runs a structural change and puts the selection back. Boundary points are
// saved before the change (moving a node resets live ranges inside it) and
// restored afterwards; `remap` maps replaced elements to their replacements.
const withSelection = (
  root: HTMLElement,
  mutate: (remap: Map<Node, Node>) => void,
) => {
  const range = getEditorRange(root);
  const saved: SavedSelection | null = range && {
    sc: range.startContainer,
    so: range.startOffset,
    ec: range.endContainer,
    eo: range.endOffset,
  };
  const remap = new Map<Node, Node>();
  mutate(remap);
  if (!saved) return;

  const sc = remap.get(saved.sc) ?? saved.sc;
  const ec = remap.get(saved.ec) ?? saved.ec;
  if (!root.contains(sc) || !root.contains(ec)) {
    placeCaretAtEnd(root);
    return;
  }
  const next = document.createRange();
  next.setStart(sc, Math.min(saved.so, nodeLength(sc)));
  next.setEnd(ec, Math.min(saved.eo, nodeLength(ec)));
  selectRange(next);
};

// ----- lookups --------------------------------------------------------------

export const closestBlock = (
  node: Node,
  root: HTMLElement,
): HTMLElement | null => {
  for (
    let current: Node | null = node;
    current && current !== root;
    current = current.parentNode
  ) {
    if (isElement(current) && TEXT_BLOCKS.has(current.tagName)) return current;
  }
  return null;
};

// The nearest inline ancestor matching `test`, without leaving the block.
const closestInline = (
  node: Node,
  root: HTMLElement,
  test: (element: HTMLElement) => boolean,
): HTMLElement | null => {
  for (
    let current: Node | null = node;
    current && current !== root;
    current = current.parentNode
  ) {
    if (isElement(current)) {
      if (TEXT_BLOCKS.has(current.tagName)) return null;
      if (test(current)) return current;
    }
  }
  return null;
};

const closestMark = (node: Node, root: HTMLElement, tag: MarkTag) =>
  closestInline(node, root, (element) =>
    MARK_TAGS[tag].includes(element.tagName),
  );

const closestFont = (node: Node, root: HTMLElement) =>
  closestInline(node, root, isFontSpan);

const fontOf = (node: Node, root: HTMLElement) =>
  (closestFont(node, root)?.dataset.font as EditorFont | undefined) ?? null;

const topLevelOf = (node: Node, root: HTMLElement): Node | null => {
  let current: Node | null = node;
  while (current && current.parentNode !== root) current = current.parentNode;
  return current;
};

const quoteOf = (block: HTMLElement, root: HTMLElement) => {
  const parent = block.parentElement;
  return parent && parent.tagName === "BLOCKQUOTE" && parent.parentNode === root
    ? parent
    : null;
};

const hasContent = (node: Node) => {
  if ((node.textContent ?? "").replaceAll(ZWSP, "").length > 0) return true;
  return (
    (isElement(node) || node instanceof DocumentFragment) &&
    !!node.querySelector("img")
  );
};

const textNodesIn = (root: Node) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    nodes.push(node as Text);
  return nodes;
};

const selectedBlocks = (root: HTMLElement, range: Range) => {
  const blocks = [
    ...root.querySelectorAll<HTMLElement>("p, h1, h2, h3"),
  ].filter((block) => range.intersectsNode(block));
  if (blocks.length > 0) return blocks;
  const block = closestBlock(range.startContainer, root);
  return block ? [block] : [];
};

// Text nodes covered by a non-collapsed range, ignoring nodes it only touches
// at their very end/start.
const selectedTextNodes = (root: HTMLElement, range: Range) =>
  textNodesIn(root).filter(
    (node) =>
      range.intersectsNode(node) &&
      node.data.replaceAll(ZWSP, "").length > 0 &&
      !(node === range.startContainer && range.startOffset >= node.length) &&
      !(node === range.endContainer && range.endOffset === 0),
  );

// ----- formats (toolbar state) ------------------------------------------------

export const getFormats = (root: HTMLElement): EditorFormats => {
  const range = getEditorRange(root);
  if (!range) return EMPTY_FORMATS;
  const block = closestBlock(range.startContainer, root);
  const texts = range.collapsed ? [] : selectedTextNodes(root, range);
  const markActive = (tag: MarkTag) =>
    texts.length > 0
      ? texts.every((node) => closestMark(node, root, tag))
      : !!closestMark(range.startContainer, root, tag);

  const fonts = new Set(
    texts.length > 0
      ? texts.map((node) => fontOf(node, root))
      : [fontOf(range.startContainer, root)],
  );

  return {
    bold: markActive("strong"),
    italic: markActive("em"),
    font: fonts.size === 1 ? [...fonts][0] : "mixed",
    h1: block?.tagName === "H1",
    h2: block?.tagName === "H2",
    quote: !!block && !!quoteOf(block, root),
  };
};

// ----- marks ----------------------------------------------------------------

// Moves `node` out of its `mark` ancestor, splitting the mark into the parts
// before and after it.
const unwrapAround = (node: Node, mark: HTMLElement) => {
  const before = document.createRange();
  before.setStart(mark, 0);
  before.setEndBefore(node);
  const head = before.extractContents();

  const after = document.createRange();
  after.setStartAfter(node);
  after.setEnd(mark, mark.childNodes.length);
  const tail = after.extractContents();

  if (hasContent(head)) {
    const clone = mark.cloneNode(false);
    clone.appendChild(head);
    mark.before(clone);
  }
  if (hasContent(tail)) {
    const clone = mark.cloneNode(false);
    clone.appendChild(tail);
    mark.after(clone);
  }
  mark.replaceWith(...mark.childNodes);
};

const mergeAdjacentMarks = (root: HTMLElement) => {
  for (const mark of root.querySelectorAll<HTMLElement>(INLINE_SELECTOR)) {
    const previous = mark.previousSibling;
    if (
      isElement(previous) &&
      previous.tagName === mark.tagName &&
      previous.dataset.font === mark.dataset.font
    ) {
      previous.append(...mark.childNodes);
      mark.remove();
    }
  }
};

// Splits `mark` at the caret and puts `sentinel` between the halves, outside
// the mark but still inside the marks nested within it (leaving <strong> from
// inside <strong><em> keeps the italic).
const leaveMarkAtCaret = (range: Range, mark: HTMLElement, sentinel: Text) => {
  // Shallow copies of the elements between the caret and the mark, innermost
  // first.
  const nested: HTMLElement[] = [];
  for (
    let current: Node | null = range.startContainer;
    current && current !== mark;
    current = current.parentNode
  ) {
    if (isElement(current))
      nested.push(current.cloneNode(false) as HTMLElement);
  }

  const after = document.createRange();
  after.setStart(range.startContainer, range.startOffset);
  after.setEnd(mark, mark.childNodes.length);
  const tail = after.extractContents();

  let holder: ChildNode = sentinel;
  for (const element of nested) {
    element.appendChild(holder);
    holder = element;
  }
  mark.after(holder);
  if (hasContent(tail)) {
    const clone = mark.cloneNode(false);
    clone.appendChild(tail);
    holder.after(clone);
  }
  if (!hasContent(mark)) mark.remove();
};

// Inserts `element` holding a caret sentinel at the caret.
const insertMarkAtCaret = (
  root: HTMLElement,
  range: Range,
  element: HTMLElement,
  sentinel: Text,
) => {
  if (!closestBlock(range.startContainer, root)) return false;
  element.append(sentinel);
  range.insertNode(element);
  return true;
};

const toggleCollapsedMark = (root: HTMLElement, range: Range, tag: MarkTag) => {
  const sentinel = document.createTextNode(ZWSP);
  const mark = closestMark(range.startContainer, root, tag);
  if (mark) leaveMarkAtCaret(range, mark, sentinel);
  else if (
    !insertMarkAtCaret(root, range, document.createElement(tag), sentinel)
  )
    return;
  collapseAt(sentinel, sentinel.length);
};

// Splits the boundary text nodes so the range covers whole text nodes, and
// returns those text nodes.
const splitToTextNodes = (root: HTMLElement, range: Range) => {
  let {
    startContainer: sc,
    startOffset: so,
    endContainer: ec,
    endOffset: eo,
  } = range;
  if (isText(ec) && eo > 0 && eo < ec.length) ec.splitText(eo);
  if (isText(sc) && so > 0 && so < sc.length) {
    const tail = sc.splitText(so);
    if (sc === ec) {
      ec = tail;
      eo = tail.length;
    }
    sc = tail;
    so = 0;
  }
  const covered = document.createRange();
  covered.setStart(sc, so);
  covered.setEnd(ec, eo);
  return selectedTextNodes(root, covered);
};

const selectTextNodes = (texts: Text[]) => {
  const first = texts[0];
  const last = texts[texts.length - 1];
  const next = document.createRange();
  next.setStart(first, 0);
  next.setEnd(last, last.length);
  selectRange(next);
};

export const toggleMark = (root: HTMLElement, tag: MarkTag) => {
  const range = getEditorRange(root);
  if (!range) return;
  if (range.collapsed) {
    toggleCollapsedMark(root, range, tag);
    return;
  }

  const texts = splitToTextNodes(root, range);
  if (texts.length === 0) return;

  const active = texts.every((node) => closestMark(node, root, tag));
  for (const node of texts) {
    const mark = closestMark(node, root, tag);
    if (active && mark) {
      unwrapAround(node, mark);
    } else if (!active && !mark && closestBlock(node, root)) {
      const element = document.createElement(tag);
      node.before(element);
      element.append(node);
    }
  }
  mergeAdjacentMarks(root);
  selectTextNodes(texts);
};

const createFontSpan = (font: EditorFont) => {
  const span = document.createElement("span");
  span.dataset.font = font;
  return span;
};

// Typeface: a selection changes only the selected text; a collapsed caret
// switches the typeface for what is typed next. null is the default face.
export const setFont = (root: HTMLElement, font: EditorFont | null) => {
  const range = getEditorRange(root);
  if (!range) return;

  if (range.collapsed) {
    const current = closestFont(range.startContainer, root);
    if ((current?.dataset.font ?? null) === font) return;
    const sentinel = document.createTextNode(ZWSP);
    if (current) {
      leaveMarkAtCaret(range, current, sentinel);
      if (font) {
        const span = createFontSpan(font);
        sentinel.before(span);
        span.append(sentinel);
      }
    } else if (
      !font ||
      !insertMarkAtCaret(root, range, createFontSpan(font), sentinel)
    ) {
      return;
    }
    collapseAt(sentinel, sentinel.length);
    return;
  }

  const texts = splitToTextNodes(root, range);
  if (texts.length === 0) return;
  for (const node of texts) {
    const current = closestFont(node, root);
    if ((current?.dataset.font ?? null) === font) continue;
    if (current) unwrapAround(node, current);
    if (font && closestBlock(node, root)) {
      const span = createFontSpan(font);
      node.before(span);
      span.append(node);
    }
  }
  mergeAdjacentMarks(root);
  selectTextNodes(texts);
};

// ----- blocks ---------------------------------------------------------------

const renameBlock = (
  block: HTMLElement,
  tag: string,
  remap?: Map<Node, Node>,
) => {
  if (block.tagName === tag.toUpperCase()) return block;
  const next = document.createElement(tag);
  next.append(...block.childNodes);
  block.replaceWith(next);
  remap?.set(block, next);
  return next;
};

// Block style (머리말 h1, 부머리말 h2, 본문 p). A selection converts the
// selected blocks. A collapsed caret leaves the text already written alone:
// an empty block is converted, otherwise a new `tag` block is opened at the
// caret (between the text before and after it) and typing continues there.
export const setBlockType = (root: HTMLElement, tag: BlockTag) => {
  const range = ensureCaretBlock(root);
  if (!range) return;

  if (!range.collapsed) {
    const blocks = selectedBlocks(root, range);
    withSelection(root, (remap) => {
      for (const block of blocks) renameBlock(block, tag, remap);
    });
    return;
  }

  const block = closestBlock(range.startContainer, root);
  if (!block || block.tagName === tag.toUpperCase()) return;
  if (!hasContent(block)) {
    const next = renameBlock(block, tag);
    collapseAt(next, 0);
    return;
  }

  const headRange = document.createRange();
  headRange.setStart(block, 0);
  headRange.setEnd(range.startContainer, range.startOffset);
  const tailRange = document.createRange();
  tailRange.setStart(range.startContainer, range.startOffset);
  tailRange.setEnd(block, block.childNodes.length);
  const headEmpty = !hasContent(headRange.cloneContents());
  const tailEmpty = !hasContent(tailRange.cloneContents());

  const next = createBlock(tag);
  if (headEmpty) {
    block.before(next);
  } else {
    if (!tailEmpty) {
      const rest = document.createElement(block.tagName.toLowerCase());
      rest.append(tailRange.extractContents());
      block.after(rest);
    } else {
      tailRange.deleteContents();
    }
    fillIfEmpty(block);
    block.after(next);
  }
  collapseAt(next, 0);
};

// Moves a block out of its blockquote, splitting the quote around it.
const liftOutOfQuote = (block: HTMLElement, quote: HTMLElement) => {
  const following: Node[] = [];
  for (let node = block.nextSibling; node; node = node.nextSibling)
    following.push(node);
  if (following.length > 0) {
    const rest = document.createElement("blockquote");
    rest.append(...following);
    quote.after(rest);
  }
  quote.after(block);
  if (!quote.hasChildNodes()) quote.remove();
};

// Blockquote toggle: wraps the selected top-level blocks in one
// <blockquote>, or lifts them back out as plain blocks when all are quoted.
export const toggleBlockquote = (root: HTMLElement) => {
  const range = getEditorRange(root);
  if (!range) return;
  const blocks = selectedBlocks(root, range);
  if (blocks.length === 0) return;

  withSelection(root, () => {
    if (blocks.every((block) => quoteOf(block, root))) {
      for (const block of blocks) {
        const quote = quoteOf(block, root);
        if (quote) liftOutOfQuote(block, quote);
      }
      return;
    }

    const first = topLevelOf(blocks[0], root);
    const last = topLevelOf(blocks[blocks.length - 1], root);
    if (!first || !last) return;
    const nodes: Node[] = [];
    for (let node: Node | null = first; node; node = node.nextSibling) {
      nodes.push(node);
      if (node === last) break;
    }
    const quote = document.createElement("blockquote");
    first.parentNode?.insertBefore(quote, first);
    for (const node of nodes) {
      if (isElement(node) && node.tagName === "BLOCKQUOTE") {
        quote.append(...node.childNodes);
        node.remove();
      } else {
        quote.append(node);
      }
    }
  });
};

// ----- typing ---------------------------------------------------------------

// Makes sure the caret sits inside a text block, creating a <p> when it is
// directly in the root (e.g. after everything was deleted).
const ensureCaretBlock = (root: HTMLElement): Range | null => {
  const range = getEditorRange(root);
  if (!range) return null;
  if (closestBlock(range.startContainer, root)) return range;
  const block = createBlock("p");
  const anchor = topLevelOf(range.startContainer, root);
  if (anchor && anchor !== root)
    anchor.parentNode?.insertBefore(block, anchor.nextSibling);
  else range.insertNode(block);
  collapseAt(block, 0);
  return getEditorRange(root);
};

const fillIfEmpty = (block: HTMLElement) => {
  if (!hasContent(block) && !block.querySelector("br"))
    block.replaceChildren(document.createElement("br"));
};

// Enter: splits the current block at the caret. The new block keeps the
// heading level when text moves with it, otherwise it is a <p>. Enter on an
// empty block inside a quote leaves the quote (as TipTap did).
export const splitBlock = (root: HTMLElement) => {
  const range = ensureCaretBlock(root);
  if (!range) return;
  if (!range.collapsed) range.deleteContents();
  const block = closestBlock(range.startContainer, root);
  if (!block) return;

  const quote = quoteOf(block, root);
  if (quote && !hasContent(block)) {
    liftOutOfQuote(block, quote);
    collapseAt(block, 0);
    return;
  }

  const tailRange = document.createRange();
  tailRange.setStart(range.startContainer, range.startOffset);
  tailRange.setEnd(block, block.childNodes.length);
  const tail = tailRange.extractContents();
  const moved = hasContent(tail);

  const next = document.createElement(
    moved ? block.tagName.toLowerCase() : "p",
  );
  if (moved) next.append(tail);
  fillIfEmpty(block);
  fillIfEmpty(next);
  block.after(next);
  collapseAt(next, 0);
};

const insertTextAtCaret = (root: HTMLElement, text: string) => {
  const range = ensureCaretBlock(root);
  if (!range || !text) return;
  range.deleteContents();
  const node = document.createTextNode(text);
  range.insertNode(node);
  collapseAt(node, node.length);
};

// Paste: plain text only, one paragraph per line.
export const insertPlainText = (root: HTMLElement, text: string) => {
  const range = getEditorRange(root);
  if (!range) return;
  range.deleteContents();
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((line, index) => {
      if (index > 0) splitBlock(root);
      insertTextAtCaret(root, line);
    });
};

// Inserts an <img> as its own block after the current block (replacing it
// when it is empty) and continues in the paragraph below it.
export const insertImage = (root: HTMLElement, src: string) => {
  const range = getEditorRange(root);
  const block = range && closestBlock(range.startContainer, root);
  const top = block && topLevelOf(block, root);

  const image = document.createElement("img");
  image.setAttribute("src", src);
  if (block && top === block && !hasContent(block)) block.replaceWith(image);
  else if (top) top.parentNode?.insertBefore(image, top.nextSibling);
  else root.append(image);

  let next = image.nextElementSibling;
  if (!next || !TEXT_BLOCKS.has(next.tagName)) {
    next = createBlock("p");
    image.after(next);
  }
  collapseAt(next, 0);
};

// ----- normalisation ----------------------------------------------------------

// Keeps the content in the block model after native editing (typing into an
// empty editor, browser-inserted <div>/<span>/<b>/<i>, style attributes, stray
// text) and removes caret sentinels that are no longer needed.
const isBlockChild = (node: Node, allowed: Set<string>) =>
  isElement(node) && allowed.has(node.tagName);

const QUOTE_CHILDREN = new Set([...TEXT_BLOCKS, "IMG"]);

const needsNormalizing = (root: HTMLElement) =>
  !root.firstChild ||
  !!root.querySelector(
    `span:not(${FONT_SELECTOR}), font, [style], [class], b, i, div`,
  ) ||
  [...root.childNodes].some((node) => !isBlockChild(node, ROOT_BLOCKS)) ||
  [...root.querySelectorAll(":scope > blockquote")].some(
    (quote) =>
      !quote.firstChild ||
      [...quote.childNodes].some((node) => !isBlockChild(node, QUOTE_CHILDREN)),
  );

export const normalizeContent = (root: HTMLElement) => {
  removeStaleSentinels(root);
  // The selection is only touched when the structure really has to change,
  // so normal typing (and the keyboard's autocorrect state) is left alone.
  if (!needsNormalizing(root)) return;

  const range = getEditorRange(root);
  const caretNode = range?.collapsed ? range.startContainer : null;

  withSelection(root, (remap) => {
    for (const element of root.querySelectorAll(
      `span:not(${FONT_SELECTOR}), font`,
    ))
      element.replaceWith(...element.childNodes);
    for (const element of root.querySelectorAll("[style], [class]")) {
      element.removeAttribute("style");
      element.removeAttribute("class");
    }
    for (const element of root.querySelectorAll<HTMLElement>("b"))
      renameBlock(element, "strong", remap);
    for (const element of root.querySelectorAll<HTMLElement>("i"))
      renameBlock(element, "em", remap);
    for (const element of root.querySelectorAll<HTMLElement>("div"))
      renameBlock(element, "p", remap);

    // Root children must be blocks: wrap runs of stray inline nodes in <p>.
    let paragraph: HTMLElement | null = null;
    for (const node of [...root.childNodes]) {
      if (isElement(node) && ROOT_BLOCKS.has(node.tagName)) {
        paragraph = null;
        continue;
      }
      if (isText(node) && !node.data.trim() && node !== caretNode) {
        node.remove();
        continue;
      }
      if (!paragraph) {
        paragraph = document.createElement("p");
        root.insertBefore(paragraph, node);
      }
      paragraph.append(node);
    }

    // Blockquote children must be text blocks too.
    for (const quote of root.querySelectorAll<HTMLElement>(
      ":scope > blockquote",
    )) {
      let inner: HTMLElement | null = null;
      for (const node of [...quote.childNodes]) {
        if (isBlockChild(node, QUOTE_CHILDREN)) {
          inner = null;
          continue;
        }
        if (!inner) {
          inner = document.createElement("p");
          quote.insertBefore(inner, node);
        }
        inner.append(node);
      }
      if (!quote.hasChildNodes()) quote.remove();
    }

    if (!root.firstChild) root.append(createBlock("p"));
  });
};

// Drops caret sentinels once real text sits next to them, and abandoned ones
// the caret has left.
const removeStaleSentinels = (root: HTMLElement) => {
  const range = getEditorRange(root);
  const caretNode = range?.collapsed ? range.startContainer : null;

  for (const node of textNodesIn(root)) {
    if (!node.data.includes(ZWSP)) continue;
    if (node === caretNode && range) {
      if (node.data === ZWSP) continue;
      const before =
        node.data.slice(0, range.startOffset).split(ZWSP).length - 1;
      const offset = range.startOffset - before;
      node.data = node.data.replaceAll(ZWSP, "");
      collapseAt(node, offset);
    } else if (node.data === ZWSP) {
      const parent = node.parentElement;
      node.remove();
      if (parent?.matches(INLINE_SELECTOR) && !parent.hasChildNodes())
        parent.remove();
    } else {
      node.data = node.data.replaceAll(ZWSP, "");
    }
  }
};

// Puts loaded HTML into the editor: whitespace-only text between blocks is
// removed and empty blocks get a <br> so the caret can be placed in them.
export const loadContent = (root: HTMLElement, html: string) => {
  root.innerHTML = html;
  for (const parent of [
    root,
    ...root.querySelectorAll(":scope > blockquote"),
  ]) {
    for (const node of [...parent.childNodes]) {
      if (isText(node) && !node.data.trim()) node.remove();
    }
  }
  for (const block of root.querySelectorAll<HTMLElement>("p, h1, h2, h3"))
    fillIfEmpty(block);
  if (!root.firstChild) root.append(createBlock("p"));
};

// The saved HTML: the editing-only <br> in empty blocks and caret sentinels
// are removed so the output matches what TipTap produced.
export const serializeContent = (root: HTMLElement) => {
  const clone = root.cloneNode(true) as HTMLElement;
  for (const node of textNodesIn(clone)) {
    if (node.data.includes(ZWSP)) node.data = node.data.replaceAll(ZWSP, "");
  }
  for (const mark of clone.querySelectorAll(INLINE_SELECTOR)) {
    if (!hasContent(mark)) mark.remove();
  }
  for (const block of clone.querySelectorAll<HTMLElement>("p, h1, h2, h3")) {
    if (
      block.childNodes.length === 1 &&
      isElement(block.firstChild) &&
      block.firstChild.tagName === "BR"
    ) {
      block.replaceChildren();
    }
  }
  return clone.innerHTML;
};

// The placeholder shows only on an untouched editor: a single empty text block
// (whitespace counts as content, so it hides on the first keystroke).
export const showsPlaceholder = (root: HTMLElement) =>
  root.childElementCount === 1 &&
  !!root.firstElementChild &&
  TEXT_BLOCKS.has(root.firstElementChild.tagName) &&
  (root.textContent ?? "").replaceAll(ZWSP, "") === "";
