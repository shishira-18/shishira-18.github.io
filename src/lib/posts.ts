import { getCollection, type CollectionEntry } from "astro:content";
import { topics } from "./topics";

const noTopic = "No topic yet"; // only a draft can be here

/** A draft uses its Obsidian file name as the title and today as the date until it is posted. */
function fill({ data, filePath, id }: CollectionEntry<"drafts">) {
  const date = new Date(data.date ?? NaN);
  return {
    title: String(data.title || filePath?.split("/").pop()?.replace(/\.md$/, "") || id),
    line: String(data.line ?? ""),
    topic: topics.find((topic) => topic === data.topic) ?? noTopic,
    read: data.read ? String(data.read) : undefined,
    date: Number.isNaN(date.valueOf()) ? new Date() : date,
  };
}

/** Newest first. Drafts appear only while you preview on your own computer. */
export async function getPosts() {
  const posts = (await getCollection("posts")).map((entry) => ({ entry, draft: false }));
  const drafts = import.meta.env.DEV
    ? (await getCollection("drafts")).map((entry) => ({ entry: { ...entry, data: fill(entry) }, draft: true }))
    : [];
  return [...posts, ...drafts].sort(
    (a, b) => b.entry.data.date.valueOf() - a.entry.data.date.valueOf() || b.entry.id.localeCompare(a.entry.id),
  );
}

export type Post = Awaited<ReturnType<typeof getPosts>>[number];

/** The topics that have posts. Inside a topic the oldest post is first, so a new reader can start there. */
export const byTopic = (posts: Post[]) =>
  [...topics, noTopic]
    .map((name) => ({
      name,
      href: `/posts/#${topicId(name)}`,
      posts: posts.filter(({ entry }) => entry.data.topic === name).reverse(),
    }))
    .filter(({ posts }) => posts.length);

export const topicId = (name: string) => name.toLowerCase().replaceAll(" ", "-");

/** With more than 6 posts, the home page shows topics and "All posts" gets its own place in the menu. */
export const isMany = (posts: Post[]) => posts.length > 6;

/** Rough reading time, at 200 words a minute. */
export const minutes = (body = "") => `${Math.max(1, Math.round(body.split(/\s+/).length / 200))}\u00a0min\u00a0read`;

export const showDate = (date: Date, month: "long" | "short" = "long") =>
  date.toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric", timeZone: "UTC" });
