import DOMPurify from "dompurify";

// Tags the article editor produces (and the RN editor used to produce).
const ARTICLE_TAGS = [
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "blockquote",
  "img",
  // Typeface marks: <span data-font="myeongjo" | "handwriting">.
  "span",
];
const ARTICLE_ATTRS = ["src", "alt", "data-font"];

// User-written HTML is rendered straight into the page, so it is always
// sanitized first. DOMPurify needs a DOM; during prerender there is no article
// data anyway, so an empty string is returned.
export const sanitizeArticleHtml = (html: string) =>
  typeof window === "undefined"
    ? ""
    : DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ARTICLE_TAGS,
        ALLOWED_ATTR: ARTICLE_ATTRS,
        ALLOW_DATA_ATTR: false,
      });
