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
read: "What I read or watched (can be left out)"
date: 2027-01-03
---
```

4. Run `npm run build`. It stops with an error if the title, line, date or a picture is missing.

`Blog/Drafts/` and Obsidian's settings are never sent to GitHub.
