// Cloudflare Pages Function
// Deployed route: /api/status
//
// This runs on Cloudflare's edge, not in the visitor's browser, so it can
// call the plain http:// VPS services without being blocked by the
// browser's mixed-content policy (which is what breaks a client-side
// fetch() when the dashboard itself is served over https://).

const SERVICES = [
  { name: "Emby", url: "http://140.245.205.16:8096" },
  { name: "qBittorrent", url: "http://140.245.205.16:8080" },
  { name: "File Browser", url: "http://140.245.205.16:8081" },
];

const TIMEOUT_MS = 4000;

async function checkOne(service) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(service.url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
    });
    clearTimeout(timer);
    // Any response at all (even a redirect/login page) means the
    // service is reachable and answering.
    return { name: service.name, up: true, statusCode: res.status };
  } catch (err) {
    clearTimeout(timer);
    return { name: service.name, up: false, error: String(err && err.message ? err.message : err) };
  }
}

export async function onRequestGet() {
  const results = await Promise.all(SERVICES.map(checkOne));

  return new Response(
    JSON.stringify({ checkedAt: new Date().toISOString(), results }),
    {
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      },
    }
  );
}
