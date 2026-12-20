import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApiApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SCHEMA_PATH = path.join(ROOT_DIR, 'db', 'schema.sql');

function loadLocalEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  const merged = { ...process.env };
  if (!existsSync(envPath)) return merged;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (merged[key] === undefined) merged[key] = val;
  }
  return merged;
}

async function toWebRequest(req, baseOrigin) {
  const url = `${baseOrigin}${req.url || '/'}`;
  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      for (const item of val) headers.append(key, item);
    } else {
      headers.set(key, val);
    }
  }
  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const bodyChunks = [];
  if (hasBody) {
    for await (const chunk of req) {
      bodyChunks.push(chunk);
    }
  }
  return new Request(url, {
    method,
    headers,
    ...(hasBody ? { body: Buffer.concat(bodyChunks) } : {})
  });
}

async function sendWebResponse(res, webRes) {
  res.statusCode = webRes.status;
  const setCookies = typeof webRes.headers.getSetCookie === 'function'
    ? webRes.headers.getSetCookie()
    : [];
  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return;
    res.setHeader(key, value);
  });
  if (setCookies.length > 0) {
    res.setHeader('Set-Cookie', setCookies);
  }
  const arrayBuf = await webRes.arrayBuffer();
  res.end(Buffer.from(arrayBuf));
}

export async function startLocalServer({
  dbPath = null,
  port = null,
  host = '127.0.0.1',
  env = loadLocalEnv(),
  oauthFetch = null,
  paymentFetch = null,
  turnstileFetch = null,
  extraRoutes = null
} = {}) {
  const targetDbPath = dbPath || env.LOCAL_DB_PATH || path.join(ROOT_DIR, '.local-db', 'buketini-gonder.sqlite');
  if (targetDbPath !== ':memory:') {
    mkdirSync(path.dirname(path.resolve(targetDbPath)), { recursive: true });
  }

  const db = new DatabaseSync(targetDbPath);
  const schemaSql = readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  const app = createApiApp({ db, env, oauthFetch, paymentFetch, turnstileFetch, extraRoutes });
  const targetPort = port !== null ? port : Number(env.API_PORT || 8788);

  const server = http.createServer(async (req, res) => {
    const addr = server.address();
    const origin = `http://${host}:${typeof addr === 'object' && addr ? addr.port : targetPort}`;
    try {
      const webReq = await toWebRequest(req, origin);
      const webRes = await app.fetch(webReq);
      await sendWebResponse(res, webRes);
    } catch (err) {
      console.error('Local server error:', err?.message || err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'internal_error' }));
    }
  });

  await new Promise((resolve) => server.listen(targetPort, host, resolve));
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : targetPort;
  const baseUrl = `http://${host}:${actualPort}`;

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { server, app, db, port: actualPort, baseUrl, close };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  startLocalServer().then(({ baseUrl }) => {
    console.log(`Buketini Gönder local API listening at ${baseUrl}`);
  });
}
