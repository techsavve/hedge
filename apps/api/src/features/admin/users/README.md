# admin/users

Admins manage pilots and admins, and send invites.

## Flow

```
POST /admin/users ─▶ users(status=invited) ─▶ invites(token hash) ─▶ Mailer.send (smtp | console | none)
```

## Endpoints

```
GET    /admin/users?role=pilot|admin
POST   /admin/users              {email,name,role,accountCode?} → {user, inviteUrl, emailSent}
GET    /admin/users/:id
PATCH  /admin/users/:id          {name?,role?,status?: active|disabled, accountCode?}
DELETE /admin/users/:id          (cascades to sessions, evaluations, MT accounts)
POST   /admin/users/:id/invite   → re-issue the invite
POST   /admin/users/:id/password-reset → {resetUrl, emailSent}; active users only (409 user_not_active otherwise)
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Pilots get the next free account code (ACCOUNT_CODE_PREFIX + 2 digits) when none is given. Without SMTP_URL the admin gets the link to share by hand (emailSent=false). Admins cannot demote, disable or delete themselves; disabling signs a user out everywhere. A password reset link (see auth/password) replaces the user's earlier unused one; emailSent follows the invite rule.
