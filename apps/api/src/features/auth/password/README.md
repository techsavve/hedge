# auth/password

Forgotten passwords: a one-time link by email, asked for by the user or sent by an admin.

## Flow

```
POST /forgot {email} ─▶ active user? ─▶ password_resets (sha256 of token) ─▶ Mailer.send /reset-password/<token>
admin: POST /admin/users/:id/password-reset ───────┘
link ─▶ GET /reset/:token ─▶ POST /reset/:token {password} ─▶ new hash + reset used + all sessions ended + new session
```

## Endpoints

```
POST /auth/password/forgot        {email} → {ok:true} always (never reveals whether the account exists)
GET  /auth/password/reset/:token  → {email,expiresAt}
POST /auth/password/reset/:token  {password} → the user; sets a fresh hedge_sid cookie
```

Errors for the token routes: 404 `reset_invalid` (unknown link), 410 `reset_used`, 410 `reset_expired`, 410 `account_disabled`; 400 `validation_failed` for a malformed token or a password under 8 characters.

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Only `active` users get a link; invited users accept their invite instead. Tokens are 32 random bytes; only their sha256 is stored. One use; a new link replaces the user's earlier unused one. Resetting signs the user out everywhere, then signs them in. Tokens are stripped from request logs, and the logs carry only `user_id`. The self-service email is sent without waiting so a slow mail server does not reveal which emails exist; a failed or unconfigured mailer is logged as a warning and the answer is still `{ok:true}` (the creation of the reset itself still takes a few ms more for real accounts). Rate-limited with the other auth writes (30 / 15 min / IP). Config: RESET_TTL_MINUTES (default 60), WEB_URL.
