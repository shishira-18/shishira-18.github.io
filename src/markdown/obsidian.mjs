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

// A line that is only a formula, like "change = new - old", is set apart so it is easy to find again.
function formula(node) {
  const text = node.type === "paragraph" && node.children.length === 1 && node.children[0].value;
  if (!text || text.length > 120 || !/^[a-z][\w ]{0,30} = [^.!?\n]+$/i.test(text)) return node;
  const [main, rest] = text.replaceAll(" - ", " − ").split(/, (?=(?:where|as|when|if) )/);
  const span = (name, value) => ({
    type: "emphasis",
    data: { hName: "span", hProperties: { className: [name] } },
    children: [{ type: "text", value }],
  });
  return {
    type: "paragraph",
    data: { hProperties: { className: ["formula"] } },
    children: rest ? [span("main", main), { type: "text", value: " " }, span("rest", rest)] : [span("main", main)],
  };
}

export default () => (tree) => {
  tree.children = tree.children.map(formula);
  walk(tree);
};
