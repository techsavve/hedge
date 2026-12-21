/**
 * Embedded serverless entrypoint for hosting the Express API inside apps/web
 * (e.g. a single Vercel project). Keeps a module-scoped runtime across warm
 * invocations and dispatches Web Fetch Requests directly to Express in-process.
 */
import { IncomingMessage, ServerResponse } from "node:http";
import type { Socket } from "node:net";
import { Duplex } from "node:stream";
import { createPool, sessionsRepo } from "@hedge/db";
import { createConsoleMailer, createSmtpMailer, type Mailer } from "@hedge/infra";
import type { Express } from "express";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import type { Deps } from "./deps.ts";
import { createLogger } from "./lib/logger.ts";

export interface EmbeddedRuntime {
  app: Express;
  deps: Deps;
}

const RUNTIME_KEY = Symbol.for("hedge.api.embeddedRuntime");
const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

class MockSocket extends Duplex {
  remoteAddress: string;
  encrypted: boolean;

  constructor(remoteAddress: string, encrypted: boolean) {
    super();
    this.remoteAddress = remoteAddress;
    this.encrypted = encrypted;
  }

  override _read(): void {}

  override _write(_chunk: unknown, _encoding: BufferEncoding, callback: (error?: Error | null) => void): void {
    callback();
  }

  setTimeout(): this {
    return this;
  }

  setNoDelay(): this {
    return this;
  }

  setKeepAlive(): this {
    return this;
  }
}

/** Lazily constructs and caches the Express app + Postgres pool across warm invocations. */
export function getEmbeddedRuntime(): EmbeddedRuntime {
  const g = globalThis as Record<symbol, EmbeddedRuntime | undefined>;
  const cached = g[RUNTIME_KEY];
  if (cached) return cached;

  const env: NodeJS.ProcessEnv = { ...process.env };
  if (!env.WEB_URL) {
    const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
    if (vercelHost) env.WEB_URL = `https://${vercelHost}`;
  }

  const config = loadConfig(env);
  const log = createLogger(config.LOG_LEVEL);
  const db = createPool(config.DATABASE_URL);

  let mailer: Mailer | null = null;
  if (config.SMTP_URL) mailer = createSmtpMailer(config.SMTP_URL, config.MAIL_FROM);
  else if (config.NODE_ENV !== "production") mailer = createConsoleMailer();
  else log.warn("SMTP_URL is not set: invite emails are not sent; admins copy the link instead");

  const deps: Deps = { config, db, mailer, log };
  const app = createApp(deps);
  const runtime: EmbeddedRuntime = { app, deps };
  g[RUNTIME_KEY] = runtime;
  return runtime;
}

/** Dispatches a Web Fetch Request to an Express app in-process without opening a socket. */
export async function dispatchExpress(app: Express, req: Request, urlPath: string): Promise<Response> {
  const method = req.method.toUpperCase();
  const bodyBuf = method === "GET" || method === "HEAD" ? null : Buffer.from(await req.arrayBuffer());

  const forwardedFor = req.headers.get("x-forwarded-for");
  const remoteAddress = forwardedFor?.split(",")[0]?.trim() || "127.0.0.1";
  const encrypted = req.headers.get("x-forwarded-proto") === "https" || req.url.startsWith("https:");
  const socket = new MockSocket(remoteAddress, encrypted);

  const nodeReq = new IncomingMessage(socket as unknown as Socket);
  nodeReq.method = method;
  nodeReq.url = urlPath;
  nodeReq.httpVersion = "1.1";
  nodeReq.httpVersionMajor = 1;
  nodeReq.httpVersionMinor = 1;

  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    nodeReq.headers[lower] = value;
    nodeReq.rawHeaders.push(key, value);
  });
  if (bodyBuf && bodyBuf.length > 0 && !nodeReq.headers["content-length"]) {
    nodeReq.headers["content-length"] = String(bodyBuf.length);
  }

  if (bodyBuf && bodyBuf.length > 0) nodeReq.push(bodyBuf);
  nodeReq.push(null);

  const nodeRes = new ServerResponse(nodeReq);
  const chunks: Buffer[] = [];
  let sent = false;

  Object.defineProperty(nodeRes, "headersSent", {
    configurable: true,
    get: () => sent,
  });

  const toBuffer = (chunk: unknown, encoding?: BufferEncoding): Buffer => {
    if (Buffer.isBuffer(chunk)) return chunk;
    if (chunk instanceof Uint8Array) return Buffer.from(chunk);
    return Buffer.from(String(chunk), encoding ?? "utf8");
  };

  return await new Promise<Response>((resolve, reject) => {
    const finish = () => {
      if (sent) return;
      sent = true;
      nodeRes.emit("finish");

      const status = nodeRes.statusCode || 200;
      const outHeaders = new Headers();
      for (const [key, val] of Object.entries(nodeRes.getHeaders())) {
        if (val === undefined) continue;
        if (Array.isArray(val)) {
          for (const item of val) outHeaders.append(key, String(item));
        } else {
          outHeaders.set(key, String(val));
        }
      }

      const body = NULL_BODY_STATUSES.has(status) || method === "HEAD" ? null : Buffer.concat(chunks);
      resolve(new Response(body, { status, headers: outHeaders }));
    };

    nodeRes.writeHead = function writeHead(
      statusCode: number,
      reasonOrHeaders?: string | Record<string, unknown> | readonly string[],
      maybeHeaders?: Record<string, unknown> | readonly string[],
    ) {
      nodeRes.statusCode = statusCode;
      const hdrs = typeof reasonOrHeaders === "string" ? maybeHeaders : reasonOrHeaders;
      if (hdrs && !Array.isArray(hdrs)) {
        for (const [k, v] of Object.entries(hdrs)) {
          if (v !== undefined) nodeRes.setHeader(k, v as string | number | readonly string[]);
        }
      }
      return nodeRes;
    } as typeof nodeRes.writeHead;

    nodeRes.write = function write(
      chunk: unknown,
      encodingOrCb?: BufferEncoding | ((error?: Error | null) => void),
      cb?: (error?: Error | null) => void,
    ) {
      const encoding = typeof encodingOrCb === "string" ? encodingOrCb : undefined;
      const callback = typeof encodingOrCb === "function" ? encodingOrCb : cb;
      if (chunk !== undefined && chunk !== null) chunks.push(toBuffer(chunk, encoding));
      callback?.(null);
      return true;
    } as typeof nodeRes.write;

    nodeRes.end = function end(
      chunkOrCb?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void,
    ) {
      let chunk: unknown = chunkOrCb;
      let encoding: BufferEncoding | undefined;
      let callback: (() => void) | undefined = cb;

      if (typeof chunkOrCb === "function") {
        chunk = undefined;
        callback = chunkOrCb as () => void;
      } else if (typeof encodingOrCb === "function") {
        callback = encodingOrCb;
      } else if (typeof encodingOrCb === "string") {
        encoding = encodingOrCb;
      }

      if (chunk !== undefined && chunk !== null) chunks.push(toBuffer(chunk, encoding));
      finish();
      callback?.();
      return nodeRes;
    } as typeof nodeRes.end;

    nodeRes.on("error", reject);

    try {
      app(nodeReq as never, nodeRes as never, (err?: unknown) => {
        if (err) reject(err);
        else finish();
      });
    } catch (err) {
      reject(err);
    }
  });
}

/** Handles a Next.js App Router `/api/[...path]` request directly via the embedded Express app. */
export async function handleApiRequest(req: Request, pathSegments: string[]): Promise<Response> {
  const { app } = getEmbeddedRuntime();
  const parsed = new URL(req.url);
  const targetPath = `/${pathSegments.map(encodeURIComponent).join("/")}${parsed.search}`;
  return dispatchExpress(app, req, targetPath);
}

/** Deletes expired sessions from Postgres (called by the Vercel Cron endpoint). */
export async function sweepExpiredSessions(): Promise<number> {
  const { deps } = getEmbeddedRuntime();
  return sessionsRepo.deleteExpired(deps.db);
}
