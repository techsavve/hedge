# auth/invite

Accepting an invite: the only way an account gets a password.

## Flow

```
admin invites (admin/users) ─▶ email with /invite/<token> ─▶ pilot sets password ─▶ status active + session
```

## Endpoints

```
GET  /auth/invite/:token          → {email,name,role,expiresAt} or 404/410 (used, expired, disabled)
POST /auth/invite/:token/accept   {password,name?} → activates the user and signs them in
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Tokens are 32 random bytes; only their sha256 is stored. One use; a new invite replaces the old one. Tokens are stripped from request logs. Config: INVITE_TTL_HOURS, WEB_URL.
