const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "public");
const PORT = Number(process.env.PORT) || 3000;
const WEB3FORMS_URL = "https://api.web3forms.com/submit";
const SUBJECT = "New website enquiry - Absolute Engineering Services";
const COUNTRIES = new Set(["USA", "Canada", "Other"]);
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 8;
const hits = new Map();

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
};

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendJson(res, status, payload) {
  send(res, status, JSON.stringify(payload), "application/json; charset=utf-8");
}

function clientIp(req) {
  return req.socket.remoteAddress || "unknown";
}

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function clean(value, max) {
  return String(value || "").trim().slice(0, max);
}

function parseBody(raw, contentType) {
  if (contentType.includes("application/json")) {
    const data = JSON.parse(raw || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("invalid json");
    }
    return data;
  }
  return Object.fromEntries(new URLSearchParams(raw));
}

async function handleEnquiry(req, res) {
  if (limited(clientIp(req))) {
    sendJson(res, 429, { success: false });
    return;
  }

  let raw;
  try {
    raw = await readBody(req, 20000);
  } catch (error) {
    sendJson(res, 413, { success: false });
    return;
  }

  let data;
  try {
    data = parseBody(raw, String(req.headers["content-type"] || ""));
  } catch (error) {
    sendJson(res, 400, { success: false });
    return;
  }

  if (clean(data.company_website, 200)) {
    sendJson(res, 200, { success: true });
    return;
  }

  const name = clean(data.name, 120);
  const company = clean(data.company, 160);
  const email = clean(data.email, 160);
  const country = clean(data.country, 40);
  const message = clean(data.message, 4000);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!name || !company || !emailOk || !COUNTRIES.has(country) || !message) {
    sendJson(res, 400, { success: false });
    return;
  }

  const accessKey = String(process.env.WEB3FORMS_ACCESS_KEY || "").trim();
  if (!accessKey) {
    sendJson(res, 503, { success: false });
    return;
  }

  try {
    const response = await fetch(WEB3FORMS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: accessKey,
        subject: SUBJECT,
        from_name: "Absolute Engineering Services website",
        name,
        company,
        email,
        country,
        message,
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error("submit failed");
    }
    sendJson(res, 200, { success: true });
  } catch (error) {
    sendJson(res, 502, { success: false });
  }
}

function safeFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(String(urlPath || "/").split("?")[0]);
  } catch (error) {
    return null;
  }
  const relative = decoded === "/" ? "/index.html" : decoded;
  const resolved = path.normalize(path.join(ROOT, relative));
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
    return null;
  }
  return resolved;
}

const server = http.createServer((req, res) => {
  const pathname = String(req.url || "/").split("?")[0];

  if (req.method === "POST" && pathname === "/api/enquiry") {
    handleEnquiry(req, res);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed", "text/plain; charset=utf-8");
    return;
  }

  const file = safeFile(req.url || "/");
  if (!file) {
    send(res, 400, "Bad request", "text/plain; charset=utf-8");
    return;
  }

  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) {
      send(res, 404, "Not found", "text/plain; charset=utf-8");
      return;
    }
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0");
