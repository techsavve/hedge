import type { Response } from "express";
import type { z } from "zod";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, message: string, code = defaultCode(status)) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function defaultCode(status: number): string {
  const codes: Record<number, string> = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    409: "conflict",
    410: "gone",
    429: "rate_limited",
  };
  return codes[status] ?? "error";
}

/** Success envelope: `{ data }`. Errors use `{ error: { code, message } }` (see middleware/error.ts). */
export function ok<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}

/** Validate input at the edge; the first problem becomes a 400. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    throw new HttpError(400, `${where}${issue?.message ?? "invalid input"}`, "validation_failed");
  }
  return result.data;
}
