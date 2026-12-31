// Starts the comment box on this computer with an empty test database and tries everything.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const port = 8799;
const base = `http://localhost:${port}`;
const blog = "http://localhost:4321";
const store = mkdtempSync(join(tmpdir(), "comments-test-"));
const wrangler = join(import.meta.dirname, "node_modules/.bin/wrangler");
const vars = { ORIGINS: blog, BLOG: blog, REVIEW_PASSWORD: "test-only", TURNSTILE_SECRET: "1x0000000000000000000000000000000AA" };
const flags = Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`]);
const options = { cwd: import.meta.dirname, env: { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" } };

const made = spawnSync(wrangler, ["d1", "migrations", "apply", "DB", "--local", "--persist-to", store], options);
assert.equal(made.status, 0, String(made.stderr));
const server = spawn(wrangler, ["dev", "--port", port, "--persist-to", store, "--env-file", "/dev/null", ...flags], options);
let output = "";
server.stdout.on("data", (d) => (output += d));
server.stderr.on("data", (d) => (output += d));

// Each sender gets its own address, so the "too many" limit is only met when a test wants it.
let sender = 0;
const send = (data, { origin = blog, ip = `10.0.0.${++sender}`, raw } = {}) =>
  fetch(`${base}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...(origin && { Origin: origin }) },
    body: raw ?? JSON.stringify({ post: "derivatives", name: "Asha", text: "Nice post", token: "XXXX.DUMMY.TOKEN.XXXX", ...data }),
  });
const seen = async (post = "derivatives") => (await (await fetch(`${base}/comments?post=${post}`)).json()).comments;
const form = (path, data, { cookie, origin = base, ip = "10.1.0.1" } = {}) =>
  fetch(`${base}/review${path}`, {
    method: "POST",
    redirect: "manual",
    headers: { "CF-Connecting-IP": ip, ...(origin && { Origin: origin }), ...(cookie && { Cookie: cookie }) },
    body: new URLSearchParams(data),
  });
const reviewPage = async (cookie) => (await fetch(`${base}/review`, { headers: { Cookie: cookie } })).text();

const tests = {
  async "a new comment waits and is not public"() {
    assert.equal((await send({ name: "  Asha   R ", text: "one\r\n\n\n\ntwo" })).status, 201);
    assert.deepEqual(await seen(), []);
  },
  async "bad comments are refused"() {
    const cases = [
      [{ name: " " }, 400], [{ name: "a".repeat(61) }, 400], [{ name: 5 }, 400], [{ text: "\u200B\u202E" }, 400],
      [{ text: "a".repeat(2001) }, 400], [{ post: "../x" }, 400], [{ post: "A B" }, 400], [{ token: "" }, 403], [{ token: null }, 403],
    ];
    for (const [data, status] of cases) assert.equal((await send(data)).status, status, JSON.stringify(data).slice(0, 60));
    assert.equal((await send({}, { raw: "not json" })).status, 400);
    assert.equal((await send({}, { raw: "null" })).status, 400);
    assert.equal((await send({}, { raw: "x".repeat(13_000) })).status, 413);
  },
  async "other websites cannot send"() {
    assert.equal((await send({}, { origin: "https://evil.example" })).status, 403);
    assert.equal((await send({}, { origin: null })).status, 403);
    const ask = (Origin) => fetch(`${base}/comments`, { method: "OPTIONS", headers: { Origin } });
    assert.equal((await ask(blog)).headers.get("access-control-allow-origin"), blog);
    assert.equal((await ask("https://evil.example")).status, 403);
  },
  async "the review page is closed without the password"() {
    assert.match(await reviewPage(""), /type="password"/);
    const late = `review=${Date.now() + 1e9}.${"0".repeat(64)}`;
    for (const cookie of ["", late, `review=1.${"0".repeat(64)}`]) {
      assert.doesNotMatch(await reviewPage(cookie), /Asha/);
      await form("/change", { id: 1, to: "shown" }, { cookie });
    }
    assert.deepEqual(await seen(), []);
    assert.equal((await form("/login", { password: "wrong" })).status, 401);
    assert.equal((await form("/login", { password: "" })).status, 401);
    assert.equal((await form("/login", { password: "test-only" }, { origin: "https://evil.example" })).status, 403);
  },
  async "approve, take off, delete"() {
    const signedIn = await form("/login", { password: "test-only" });
    assert.equal(signedIn.status, 303);
    const set = signedIn.headers.get("set-cookie");
    assert.match(set, /HttpOnly; Secure; SameSite=Strict/);
    const cookie = set.split(";")[0];
    const to = (id, to, more) => form("/change", { id, to }, { cookie, ...more });

    assert.match(await reviewPage(cookie), /Waiting for you \(1\)[\s\S]*Asha R/);
    assert.equal((await to(1, "shown", { origin: "https://evil.example" })).status, 403);
    assert.deepEqual(await seen(), []);
    await to(1, "shown");
    const [comment] = await seen();
    assert.deepEqual([comment.name, comment.text], ["Asha R", "one\n\ntwo"]);
    assert.deepEqual(await seen("other-post"), []);
    await to(1, "deleted"); // on the blog: must not be deleted in one tap
    assert.equal((await seen()).length, 1);
    await to(1, "hidden");
    assert.deepEqual(await seen(), []);
    await to(1, "deleted");
    assert.doesNotMatch(await reviewPage(cookie), /Asha R/);

    const evil = `<script>alert(1)</script>"'&`;
    await send({ name: evil, text: `${evil} ಕನ್ನಡ 😀` });
    const html = await reviewPage(cookie);
    assert.doesNotMatch(html, /<script/);
    assert.match(html, /ಕನ್ನಡ 😀/);
  },
  async "too many from one place are slowed down"() {
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await send({}, { ip: "10.9.9.9" })).status);
    assert.deepEqual(codes.slice(0, 5), Array(5).fill(201));
    assert.equal(codes.at(-1), 429);
    const tries = [];
    for (let i = 0; i < 7; i++) tries.push((await form("/login", { password: "x" }, { ip: "10.9.9.9" })).status);
    assert.equal(tries.at(-1), 429);
  },
};

let failed = 0;
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/comments?post=x`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error(`did not start\n${output}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const [name, run] of Object.entries(tests)) {
    try {
      await run();
      console.log("pass ", name);
    } catch (error) {
      failed++;
      console.log("FAIL ", name, "\n", error.message, error.stack.split("\n").find((l) => l.includes("test.mjs")));
    }
  }
} finally {
  server.kill("SIGTERM");
  rmSync(store, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
