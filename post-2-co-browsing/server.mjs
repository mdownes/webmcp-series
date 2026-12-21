import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const PORT = readPort(process.env.PORT);

const MIME_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".ico", "image/x-icon"],
  [".txt", "text/plain; charset=utf-8"],
]);

function readPort(value) {
  if (value === undefined || value.trim() === "") return 8080;
  const raw = value.trim();
  if (!/^\d+$/.test(raw)) {
    console.error(`Invalid PORT "${value}". Use an integer from 1 to 65535.`);
    process.exit(1);
  }
  const port = Number(raw);
  if (port < 1 || port > 65535) {
    console.error(`Invalid PORT "${value}". Use an integer from 1 to 65535.`);
    process.exit(1);
  }
  return port;
}

function send(response, status, body, headers, method) {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(body);
  response.writeHead(status, {
    "Content-Length": String(payload.length),
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(method === "HEAD" ? undefined : payload);
}

function resolvePublicPath(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl, "http://localhost").pathname);
  } catch {
    return null;
  }

  if (pathname.includes("\0") || pathname.includes("\\")) return null;

  const relative = pathname.replace(/^[/\\]+/, "");
  if (relative === "") return path.join(PUBLIC_DIR, "index.html");
  if (path.posix.isAbsolute(relative) || path.win32.isAbsolute(relative)) return null;

  const segments = relative.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    return null;
  }

  const resolved = path.resolve(PUBLIC_DIR, ...segments);
  const root = path.resolve(PUBLIC_DIR);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

async function readInsidePublic(filePath) {
  const root = await fs.realpath(PUBLIC_DIR);
  let candidate = filePath;

  let stat;
  try {
    stat = await fs.lstat(candidate);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }

  if (stat.isSymbolicLink()) {
    try {
      candidate = await fs.realpath(candidate);
      stat = await fs.stat(candidate);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

  if (stat.isDirectory()) candidate = path.join(candidate, "index.html");

  let realPath;
  try {
    realPath = await fs.realpath(candidate);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }

  const fromRoot = path.relative(root, realPath);
  if (fromRoot.startsWith(`..${path.sep}`) || fromRoot === ".." || path.isAbsolute(fromRoot)) {
    return null;
  }

  const data = await fs.readFile(realPath);
  const type = MIME_TYPES.get(path.extname(realPath).toLowerCase()) ?? "application/octet-stream";
  return { data, type };
}

async function onRequest(request, response) {
  const method = request.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    send(
      response,
      405,
      "Method not allowed\n",
      { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" },
      method,
    );
    return;
  }

  const filePath = resolvePublicPath(request.url ?? "/");
  if (!filePath) {
    send(response, 400, "Bad request\n", { "Content-Type": "text/plain; charset=utf-8" }, method);
    return;
  }

  try {
    const file = await readInsidePublic(filePath);
    if (!file) {
      send(response, 404, "Not found\n", { "Content-Type": "text/plain; charset=utf-8" }, method);
      return;
    }
    send(response, 200, file.data, { "Content-Type": file.type }, method);
  } catch (error) {
    console.error(error);
    send(response, 500, "Server error\n", { "Content-Type": "text/plain; charset=utf-8" }, method);
  }
}

function listen(host) {
  const server = http.createServer((request, response) => {
    onRequest(request, response).catch((error) => {
      console.error(error);
      if (!response.headersSent) {
        send(
          response,
          500,
          "Server error\n",
          { "Content-Type": "text/plain; charset=utf-8" },
          request.method ?? "GET",
        );
      } else {
        response.destroy();
      }
    });
  });

  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("error", onError);
      server.close();
      reject(error);
    };
    server.on("error", onError);
    const options = { port: PORT, host };
    if (host === "::1") options.ipv6Only = true;
    server.listen(options, () => {
      server.off("error", onError);
      server.on("error", (error) => console.error(error));
      resolve(host);
    });
  });
}

const hosts = ["127.0.0.1", "::1"];
const results = await Promise.allSettled(hosts.map((host) => listen(host)));
const started = results.filter((result) => result.status === "fulfilled");

if (started.length === 0) {
  for (const result of results) {
    if (result.status === "rejected") console.error(result.reason?.message ?? result.reason);
  }
  process.exit(1);
}

for (let index = 0; index < results.length; index += 1) {
  const result = results[index];
  if (result.status === "fulfilled") continue;
  const error = result.reason;
  const benign = error?.code === "EAFNOSUPPORT" || error?.code === "EADDRNOTAVAIL";
  if (!benign) {
    console.error(`Could not listen on ${hosts[index]}:${PORT}: ${error?.message ?? error}`);
  }
}

console.log(`http://localhost:${PORT}`);
