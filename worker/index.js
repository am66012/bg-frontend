/**
 * Runs for /api/* (see run_worker_first in wrangler.jsonc). Everything else is served straight from
 * dist/ by Cloudflare's asset layer, with index.html for client-side routes.
 *
 * /api/* is proxied to bg-backend on Render (env.API_ORIGIN). Keeping the API on the site's own
 * domain keeps the httpOnly SameSite=Lax session cookie first-party: calling onrender.com directly
 * from the browser would be cross-site and the cookie would not be sent.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return proxyApi(request, url, env);
    return env.ASSETS.fetch(request);
  },
};

async function proxyApi(request, url, env) {
  if (!env.API_ORIGIN) return json({ message: "API origin not configured" }, 503);
  const target = new URL(url.pathname + url.search, env.API_ORIGIN);

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) headers.set("x-forwarded-for", ip);
  // The real visitor IP for the API's rate limits. Never trust copies sent by the client;
  // the API only believes x-bindgram-client-ip when the shared PROXY_SECRET matches.
  headers.delete("x-bindgram-client-ip");
  headers.delete("x-bindgram-proxy-secret");
  if (ip && env.PROXY_SECRET) {
    headers.set("x-bindgram-client-ip", ip);
    headers.set("x-bindgram-proxy-secret", env.PROXY_SECRET);
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
    });
    // Pass the response through as-is (status, body, Set-Cookie); never cache API responses.
    const res = new Response(upstream.body, upstream);
    res.headers.set("cache-control", "no-store");
    return res;
  } catch {
    // Render's free tier sleeps when idle; the first request after a nap can fail or be slow.
    return json({ message: "The server is waking up. Try again in a few seconds." }, 502);
  }
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
