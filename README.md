# Shishira's blog

I write about what I’m learning.

## How a post gets here

`Blog/` is an Obsidian vault. It is the only place posts are written.

1. In Obsidian, press Cmd + N. The note opens in `Blog/Drafts/`. The file name is the title.
2. Run `npm run dev` and open http://localhost:4321 to see drafts and posts. Drafts show only on this computer.
3. To post, check the facts with proper sources, correct the grammar only, add the lines below at the top, and move the note to `Blog/Posts/`. Move its pictures from `Drafts/images/` to `Posts/images/` too.

```
---
title: "The title"
line: "The one line for the home page"
topic: AI
read: "What I read or watched (can be left out)"
date: 2027-01-03
---
```

4. Run `npm run build`. It stops with an error if the title, line, topic, date or a picture is missing.

`Blog/Drafts/` and Obsidian's settings are never sent to GitHub.

## Topics

Each post has one topic. The names are in `src/lib/topics.ts`; add a name there for a new topic. Inside a topic, posts are read from the oldest to the newest.

The blog changes by itself as posts are added: older posts from 2, topics and the All posts page in the menu from 7, and search from 20.

## Numbers the reader can move

Put a `try` block in a post. The first line is what the reader drags, the next lines are worked out from it, and the last line is shown large.

````
```try
h: 2 to 1 step 0.1, 1 to 0.1 step 0.05
water: 20 + 2*h + 0.5*h^2
rate: (water - 20) / h
({water} - 20) / {h}
= {rate}
```
````

The build stops if a block has a mistake. A line that is only a formula, like `change = new - old`, is set apart by itself.

## Comments

Readers send a name and a comment without an account. Each one waits until it is approved on a private page (`/review` on the comment box's address).

- `src/components/Comments.astro` is the box under each post.
- `comments/` stores the comments: a Cloudflare Worker with a D1 database, and Turnstile as the spam check.
- Try it here: copy `comments/.dev.vars.example` to `comments/.dev.vars`, run `npm install` and `npm run dev` in `comments/`, and `npm run dev` for the blog.
- `npm test` in `comments/` tries sending, approving, deleting and spam limits.
- Reader addresses are used for the spam check and never saved.
