# auth/session

Sign in, who am I, sign out.

## Flow

```
browser ─POST email+password─▶ service.login ─scrypt verify─▶ sessions (sha256 of token stored)
       ◀── Set-Cookie hedge_sid ─┘
```

## Endpoints

```
POST   /auth/session   {email,password} → sets hedge_sid cookie (httpOnly, SameSite=Lax), returns the user
GET    /auth/session   → the signed-in user (401 when signed out)
DELETE /auth/session   → ends the session
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Only `active` users can sign in; one error message for every failure. Rate-limited (30 writes / 15 min / IP). Expired sessions are swept hourly by server.ts. Config: SESSION_TTL_DAYS, COOKIE_SECURE.
