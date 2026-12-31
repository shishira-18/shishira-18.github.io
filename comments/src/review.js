// Shishira's private page: read waiting comments and choose which ones show on the blog.
const COOKIE = "review";
const DAYS = 30;
const text = new TextEncoder();

export async function review(request, env) {
  const { pathname, origin } = new URL(request.url);
  if (!env.REVIEW_PASSWORD) return page("Not ready", "<p>The password is not set yet.</p>", 503);

  if (request.method === "POST") {
    // Only forms on this page may change anything.
    if (request.headers.get("Origin") !== origin) return new Response("Not allowed", { status: 403 });
    const form = await request.formData();
    if (pathname === "/review/login") return login(request, form, env);
    if (!(await signedIn(request, env))) return back();
    if (pathname === "/review/logout") return back(cookie("", 0));
    if (pathname === "/review/change") return change(form, env);
    return new Response("Not found", { status: 404 });
  }
  if (pathname !== "/review") return new Response("Not found", { status: 404 });
  return (await signedIn(request, env)) ? showComments(env) : showLogin();
}

async function login(request, form, env) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!(await env.LOGIN_LIMIT.limit({ key: ip })).success)
    return showLogin("Too many tries. Please wait one minute.", 429);
  const given = await sign("password", String(form.get("password") ?? ""));
  const right = await sign("password", env.REVIEW_PASSWORD);
  if (!same(given, right)) return showLogin("That password is not right.", 401);
  const until = String(Date.now() + DAYS * 86_400_000);
  return back(cookie(`${until}.${hex(await sign(until, env.REVIEW_PASSWORD))}`, DAYS * 86_400));
}

async function signedIn(request, env) {
  const value = request.headers.get("Cookie")?.match(/(?:^|; )review=(\d+)\.([0-9a-f]{64})(?:;|$)/);
  if (!value || Number(value[1]) < Date.now()) return false;
  return same(text.encode(value[2]), text.encode(hex(await sign(value[1], env.REVIEW_PASSWORD))));
}

async function change(form, env) {
  const id = Number(form.get("id"));
  const to = form.get("to");
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  if (to === "shown" || to === "hidden")
    await env.DB.prepare("UPDATE comments SET status = ? WHERE id = ?").bind(to, id).run();
  // Only a hidden comment can be deleted, so one wrong tap never loses anything.
  else if (to === "deleted") await env.DB.prepare("DELETE FROM comments WHERE id = ? AND status = 'hidden'").bind(id).run();
  return back();
}

async function showComments(env) {
  const { results } = await env.DB.prepare("SELECT * FROM comments ORDER BY id DESC LIMIT 1000").all();
  const group = (status, title, empty, buttons) => {
    const found = results.filter((c) => c.status === status);
    return `<h2>${title} (${found.length})</h2>${found.length ? found.map((c) => card(c, buttons, env)).join("") : `<p class="soft">${empty}</p>`}`;
  };
  return page(
    "Comments",
    `<h1>Comments</h1>
    ${group("waiting", "Waiting for you", "Nothing is waiting.", [["shown", "Show on blog"], ["hidden", "Don't show"]])}
    ${group("shown", "On your blog", "No comments yet.", [["hidden", "Take off blog"]])}
    ${group("hidden", "Not shown", "Nothing here.", [["shown", "Show on blog"], ["deleted", "Delete for good"]])}
    <form method="post" action="/review/logout"><button class="quiet">Sign out</button></form>`,
  );
}

const card = (c, buttons, env) => `<article>
  <p class="soft"><b>${safe(c.name)}</b> on <a href="${safe(env.BLOG)}/${safe(c.post)}/">${safe(c.post)}</a>, ${day(c.sent_at)}</p>
  <p class="words">${safe(c.text)}</p>
  <form method="post" action="/review/change"><input type="hidden" name="id" value="${c.id}">
  ${buttons.map(([to, label], i) => `<button name="to" value="${to}"${i ? ' class="quiet"' : ""}>${label}</button>`).join(" ")}</form>
</article>`;

const showLogin = (problem, status = 200) =>
  page(
    "Sign in",
    `<h1>Comments</h1><form method="post" action="/review/login">
    <input type="text" name="username" value="shishira" autocomplete="username" hidden>
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    ${problem ? `<p role="alert">${problem}</p>` : ""}<button>Sign in</button></form>`,
    status,
  );

const page = (title, body, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title}</title><style>
:root{color-scheme:light dark;--page:light-dark(#f7f6f1,#1d1e1c);--ink:light-dark(#2f2e2b,#d3d0c8);--soft:light-dark(#66645d,#a09d94);--line:light-dark(#dddbd2,#3a3b37)}
body{max-width:36rem;margin:0 auto;padding:32px 22px 80px;background:var(--page);color:var(--ink);font:18px/1.6 Georgia,serif}
h1{font-size:1.6em}h2{font-size:1.05em;margin:48px 0 12px}
article{padding:18px 0;border-top:1px solid var(--line)}p{margin:0 0 12px}a{color:inherit}
.soft{color:var(--soft);font-size:.88em}.soft b{color:var(--ink)}.words{white-space:pre-wrap;overflow-wrap:anywhere}
label{display:block;margin-bottom:6px}input{box-sizing:border-box;width:100%;padding:11px 12px;margin-bottom:16px;border:1px solid var(--soft);border-radius:6px;background:none;color:inherit;font:inherit}
button{min-height:44px;padding:8px 18px;margin:0 8px 8px 0;border:1px solid var(--ink);border-radius:6px;background:var(--ink);color:var(--page);font:inherit;font-size:.9em;cursor:pointer}
button.quiet{background:none;color:var(--ink);border-color:var(--soft)}:focus-visible{outline:2px solid;outline-offset:3px}
</style>${body}</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        "Referrer-Policy": "same-origin",
        "Strict-Transport-Security": "max-age=31536000",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );

const back = (setCookie) =>
  new Response(null, { status: 303, headers: { Location: "/review", ...(setCookie && { "Set-Cookie": setCookie }) } });
const cookie = (value, age) => `${COOKIE}=${value}; Path=/review; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
const day = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const safe = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const same = (a, b) => a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a, b);
async function sign(message, secret) {
  // An empty secret is not allowed as a key, so every secret gets a fixed start.
  const key = await crypto.subtle.importKey("raw", text.encode(`blog:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", key, text.encode(message));
}
