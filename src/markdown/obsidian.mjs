// Shows two Obsidian habits the same way on the blog:
// ==text== is a highlight, and pressing Enter once starts a new line.
const pattern = /==(?=\S)([^\n]*?\S)==|[ \t]*\n/g;

function split(value) {
  const parts = [];
  let last = 0;
  for (const match of value.matchAll(pattern)) {
    if (match.index > last) parts.push({ type: "text", value: value.slice(last, match.index) });
    parts.push(
      match[1]
        ? { type: "emphasis", data: { hName: "mark" }, children: [{ type: "text", value: match[1] }] }
        : { type: "break" },
    );
    last = match.index + match[0].length;
  }
  if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
  return parts;
}

function walk(node) {
  node.children = node.children.flatMap((child) => {
    if (child.type === "text") return split(child.value);
    if (child.children) walk(child);
    return [child];
  });
}

export default () => walk;
