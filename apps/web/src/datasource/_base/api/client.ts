import type { ApiErr, ApiOk } from "@hedge/shared";
import { toast } from "../toast";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

function qs(query?: Query): string {
  if (!query) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
 * Every API call goes through here: same-origin /api (proxied to Express),
 * JSON in and out, `{ data }` unwrapped, `{ error }` turned into an ApiError.
 */
export async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}${qs(query)}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "network", "you appear to be offline — check your connection");
  }
  const json = (await res.json().catch(() => null)) as ApiOk<T> | ApiErr | null;
  if (!res.ok || !json || "error" in json) {
    const err = json && "error" in json ? json.error : { code: "error", message: `request failed (${res.status})` };
    if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/")) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new ApiError(res.status, err.code, err.message);
  }
  return json.data;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>("GET", path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

export const errorMessage = (err: unknown): string =>
  err instanceof Error ? err.message.charAt(0).toUpperCase() + err.message.slice(1) : "Something went wrong";

/** Runs an action, toasting its failure. Returns undefined on failure. */
export async function handleRequest<T>(fn: () => Promise<T>, success?: string): Promise<T | undefined> {
  try {
    const result = await fn();
    if (success) toast.success(success);
    return result;
  } catch (err) {
    toast.error(errorMessage(err));
    return undefined;
  }
}
