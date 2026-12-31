import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { topics } from "./lib/topics";

// Posts and drafts are written in Obsidian, in the Blog folder.
export const collections = {
  posts: defineCollection({
    loader: glob({ base: "./Blog/Posts", pattern: "*.md" }),
    schema: z.object({
      title: z.string().min(1),
      line: z.string().min(1), // the one line shown on the home page
      topic: z.enum(topics),
      read: z.string().nullish(), // what you read or watched
      date: z.coerce.date(),
    }),
  }),
  // A draft can be just words: anything missing is filled in for the preview.
  drafts: defineCollection({
    loader: glob({ base: "./Blog/Drafts", pattern: "*.md" }),
    schema: z.object({ title: z.any(), line: z.any(), topic: z.any(), read: z.any(), date: z.any() }).partial(),
  }),
};
