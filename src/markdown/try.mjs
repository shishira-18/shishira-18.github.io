// Turns a ```try block into numbers the reader can move:
//   h: 2 to 1 step 0.1, 1 to 0.1 step 0.05     the values the reader drags through
//   water: 20 + 2*h + 0.5*h^2                  worked out from the ones above it
//   ({water} - 20) / {h}                       shown; the last line is shown large
// Every value is worked out here, while the blog is built, so the page only looks them up.
const tidy = (n) => String(Number(n.toFixed(6)));
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function range(text) {
  const stops = text.split(",").flatMap((part) => {
    const m = part.trim().match(/^([\d.]+) to ([\d.]+) step ([\d.]+)$/);
    if (!m) throw new Error(`try block: cannot read "${part.trim()}"`);
    const [from, to, step] = m.slice(1).map(Number);
    const count = Math.round(Math.abs(to - from) / step);
    return Array.from({ length: count + 1 }, (_, i) => Number(tidy(from + Math.sign(to - from) * step * i)));
  });
  return [...new Set(stops)];
}

export function render(source) {
  const names = [];
  const rules = [];
  const shown = [];
  for (const line of source.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^([a-z]\w*): (.+)$/i);
    if (!m) shown.push(line);
    else {
      names.push(m[1]);
      rules.push(m[2]);
    }
  }
  const [name] = names;
  const rows = range(rules[0]).map((first) => {
    const row = [first];
    for (let i = 1; i < rules.length; i++) {
      const words = rules[i].match(/[a-z]\w*/gi) ?? [];
      if (/[^\w\s.+\-*/^()]/.test(rules[i]) || words.some((w) => !names.slice(0, i).includes(w)))
        throw new Error(`try block: cannot work out "${rules[i]}"`);
      row.push(new Function(...names.slice(0, i), `return ${rules[i].replaceAll("^", "**")}`)(...row));
    }
    return row.map(tidy);
  });
  const line = (text) =>
    escape(text.replaceAll(" - ", " − ")).replace(/\{(\w+)\}/g, (_, key) => {
      const i = names.indexOf(key);
      if (i < 0) throw new Error(`try block: {${key}} is not defined`);
      return `<span data-i="${i}"${i === 0 ? ' class="moving"' : ""}>${rows[0][i]}</span>`;
    });
  return `<div class="try" data-rows="${escape(JSON.stringify(rows))}">
<label><span class="name">${name} = <span data-i="0" class="moving">${rows[0][0]}</span></span>
<input type="range" min="0" max="${rows.length - 1}" value="0" aria-label="${name}"></label>
<p class="hint">Drag ${name} from ${rows[0][0]} to ${rows.at(-1)[0]}</p>
<p class="sum">${shown.map((s, i) => `<span class="${i === shown.length - 1 ? "result" : "step"}">${line(s)}</span>`).join(" ")}</p>
</div>`;
}

export default () => (tree) => {
  tree.children = tree.children.map((node) =>
    node.type === "code" && node.lang === "try" ? { type: "html", value: render(node.value) } : node,
  );
};
