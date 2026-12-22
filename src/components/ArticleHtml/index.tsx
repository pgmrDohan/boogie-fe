import {sanitizeArticleHtml} from "@/utils";

import styles from "./index.module.scss";

type ArticleHtmlProps = {
  html: string;
  // "dark" is the Flip reading style: light text on a dark background.
  tone?: "light" | "dark";
  className?: string;
};

// Renders a saved article. The same typography classes are shared with the
// editor (ArticleEditor) so what you write is what readers see.
export const ArticleHtml = ({
  html,
  tone = "light",
  className,
}: ArticleHtmlProps) => (
  <div
    className={[styles.article, tone === "dark" && styles.dark, className]
      .filter(Boolean)
      .join(" ")}
    dangerouslySetInnerHTML={{__html: sanitizeArticleHtml(html)}}
  />
);

export {styles as articleStyles};
