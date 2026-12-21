# trading/mt-accounts

MetaTrader accounts the admin sets up for pilots, shown on the pilot's dashboard.

## Flow

```
admin form ─▶ AES-256-GCM(password, ENCRYPTION_KEY) ─▶ mt_accounts ─▶ snapshot on every balance/equity change
```

## Endpoints

```
GET    /trading/mt-accounts?userId        pilots: their own
GET    /trading/mt-accounts/:id           includes balance/equity history (snapshots)
POST   /trading/mt-accounts/:id/credentials   decrypts the stored password (owner or admin; logged)
POST   /trading/mt-accounts               (admin)
PATCH  /trading/mt-accounts/:id           (admin) new balance/equity adds a snapshot
DELETE /trading/mt-accounts/:id           (admin)
```

All responses use the `{ data }` / `{ error: { code, message } }` envelope.

## Notes and limits

Balances are entered by the desk; there is no live MetaTrader connection yet. A broker/MetaApi sync would be a packages/infra port plus a worker sweep that writes snapshots.
