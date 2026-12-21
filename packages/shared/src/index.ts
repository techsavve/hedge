/** Shared code: API DTO types and pure, side-effect-free logic. */
export * from "./types.ts";
export * from "./compliance.ts";

export function assertNever(value: never): never {
  throw new Error(`unexpected value: ${String(value)}`);
}
