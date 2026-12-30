import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts } from "../lib/posts";

export async function GET(context: APIContext) {
  return rss({
    title: "Shishira K S",
    description: "Hi, I’m Shishira. I write about what I’m learning.",
    site: context.site!,
    items: (await getPosts()).map(({ entry }) => ({
      title: entry.data.title,
      description: entry.data.line,
      pubDate: entry.data.date,
      link: `/${entry.id}/`,
    })),
  });
}
