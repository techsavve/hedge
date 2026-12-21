# sop/rules

The SOP checklist every session is scored against (dynamic, admin-edited).

## Flow

```
rules ──snapshot {key,label,passed}──▶ evaluations.checks
```

## Endpoints

```
GET    /sop/rules            (everyone signed in)
POST   /sop/rules            {label, key?, description?, sortOrder?}   (admin)
PATCH  /sop/rules/:id        {label?, description?, sortOrder?, active?} (admin)
DELETE /sop/rules/:id        (admin)
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Each evaluation stores a snapshot of its checks, so editing, disabling or deleting a rule never changes past scores.
