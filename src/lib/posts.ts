import { getCollection, type CollectionEntry } from "astro:content";

/** A draft uses its Obsidian file name as the title and today as the date until it is posted. */
function fill({ data, filePath, id }: CollectionEntry<"drafts">) {
  const date = new Date(data.date ?? NaN);
  return {
    title: String(data.title || filePath?.split("/").pop()?.replace(/\.md$/, "") || id),
    line: String(data.line ?? ""),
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
    (a, b) => b.entry.data.date.valueOf() - a.entry.data.date.valueOf(),
  );
}

/** Rough reading time, at 200 words a minute. */
export const minutes = (body = "") => `${Math.max(1, Math.round(body.split(/\s+/).length / 200))}\u00a0min\u00a0read`;

export const showDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
