import "server-only";
import { handleApiRequest } from "@hedge/api/embedded";
import type { UserDto } from "@hedge/shared";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "hedge_sid";

/** The signed-in user, verified via API_URL or the embedded API in-process. null when signed out. */
export async function getSessionUser(): Promise<UserDto | null> {
  const store = await cookies();
  const sid = store.get(SESSION_COOKIE)?.value;
  if (!sid) return null;

  const cookieHeader = `${SESSION_COOKIE}=${encodeURIComponent(sid)}`;
  try {
    const res = process.env.API_URL
      ? await fetch(`${process.env.API_URL.replace(/\/$/, "")}/auth/session`, {
          headers: { cookie: cookieHeader },
          cache: "no-store",
        })
      : await handleApiRequest(
          new Request("http://localhost/api/auth/session", { headers: { cookie: cookieHeader } }),
          ["auth", "session"],
        );
    if (!res.ok) return null;
    return ((await res.json()) as { data: UserDto }).data;
  } catch {
    return null;
  }
}
