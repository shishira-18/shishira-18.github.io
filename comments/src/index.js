// The comment box behind the blog.
//   GET  /comments?post=derivatives   comments that were approved
//   POST /comments                    a new comment; it waits until it is approved
//   /review                           Shishira's private page (see review.js)
import { review } from "./review.js";

export const LIMITS = { name: 60, text: 2000, body: 12_000, waiting: 500 };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;
    // Never take a password or a comment over an open connection.
    if (url.protocol === "http:" && url.hostname !== "localhost") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (pathname === "/review" || pathname.startsWith("/review/")) return review(request, env);
    if (pathname !== "/comments") return new Response("Not found", { status: 404 });

    const origin = request.headers.get("Origin");
    const allowed = env.ORIGINS.split(",").includes(origin);
    const reply = (data, status = 200) =>
      Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          Vary: "Origin",
          ...(allowed && { "Access-Control-Allow-Origin": origin }),
        },
      });

    if (request.method === "OPTIONS") {
      if (!allowed) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        },
      });
    }

    try {
      if (request.method === "GET") return await list(searchParams.get("post"), env, reply);
      if (request.method === "POST") {
        if (!allowed) return reply({ error: "not-allowed" }, 403);
        return await add(request, env, reply);
      }
      return reply({ error: "not-allowed" }, 405);
    } catch (error) {
      console.error(error);
      return reply({ error: "broken" }, 500);
    }
  },
};

const isPost = (post) => typeof post === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(post);

async function list(post, env, reply) {
  if (!isPost(post)) return reply({ error: "post" }, 400);
  const { results } = await env.DB.prepare(
    "SELECT id, name, text, sent_at AS date FROM comments WHERE post = ? AND status = 'shown' ORDER BY id LIMIT 500",
  )
    .bind(post)
    .all();
  return reply({ comments: results });
}

async function add(request, env, reply) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!(await env.SEND_LIMIT.limit({ key: ip })).success) return reply({ error: "slow-down" }, 429);

  if (Number(request.headers.get("Content-Length")) > LIMITS.body) return reply({ error: "text" }, 413);
  const body = await request.text();
  if (body.length > LIMITS.body) return reply({ error: "text" }, 413);
  let data;
  try {
    data = JSON.parse(body);
  } catch {}
  if (!data || typeof data !== "object") return reply({ error: "broken" }, 400);

  const name = clean(data.name).replace(/\s+/g, " ");
  const text = clean(data.text).replace(/\n{3,}/g, "\n\n");
  if (!isPost(data.post)) return reply({ error: "post" }, 400);
  if (!name || name.length > LIMITS.name) return reply({ error: "name" }, 400);
  if (!text || text.length > LIMITS.text) return reply({ error: "text" }, 400);
  if (!(await isPerson(data.token, ip, env))) return reply({ error: "check" }, 403);

  // If someone floods the box, stop taking more until the waiting ones are looked at.
  const { meta } = await env.DB.prepare(
    `INSERT INTO comments (post, name, text)
     SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM comments WHERE status = 'waiting') < ?`,
  )
    .bind(data.post, name, text, LIMITS.waiting)
    .run();
  return meta.changes ? reply({ ok: true }, 201) : reply({ error: "full" }, 503);
}

// Take out invisible characters that can hide or flip words. Keeps line breaks and all languages.
function clean(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .trim();
}

// Cloudflare Turnstile: the free spam check. The address is used for the check and never saved.
async function isPerson(token, ip, env) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, ...(ip !== "unknown" && { remoteip: ip }) }),
  });
  return (await response.json()).success === true;
}
