import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import obsidian from "./src/markdown/obsidian.mjs";
import tryIt from "./src/markdown/try.mjs";

export default defineConfig({
  site: "https://shishira-18.github.io",
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  markdown: {
    // Plain code blocks: one calm colour, no rainbow text.
    syntaxHighlight: false,
    processor: unified({
      // Math needs $$ on both sides, so prices like $15 stay normal text.
      remarkPlugins: [[remarkMath, { singleDollarTextMath: false }], tryIt, obsidian],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
