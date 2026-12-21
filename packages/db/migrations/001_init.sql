-- Users, invites and sessions: everyone logs in; nobody signs up without an invite.
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL,
  name           text NOT NULL,
  role           text NOT NULL CHECK (role IN ('admin', 'pilot')),
  status         text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'disabled')),
  password_hash  text,
  account_code   text,
  last_login_at  timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));
CREATE UNIQUE INDEX users_account_code_key ON users (account_code) WHERE account_code IS NOT NULL;

CREATE TABLE invites (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash   text NOT NULL UNIQUE,
  created_by   uuid REFERENCES users (id) ON DELETE SET NULL,
  expires_at   timestamptz NOT NULL,
  accepted_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invites_user_id_idx ON invites (user_id);

CREATE TABLE sessions (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

-- SOP checklist: the admin edits the rules; each evaluation keeps a snapshot of
-- the rules it was scored against, so editing rules never rewrites history.
CREATE TABLE sop_rules (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key          text NOT NULL UNIQUE,
  label        text NOT NULL,
  description  text,
  sort_order   integer NOT NULL DEFAULT 0,
  active       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE evaluations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  session_date  date NOT NULL,
  checks        jsonb NOT NULL,
  outcome       text NOT NULL CHECK (outcome IN ('win', 'loss', 'no_trade', 'news')),
  score         numeric(5, 2) NOT NULL,
  status        text NOT NULL CHECK (status IN ('compliant', 'breach', 'pending')),
  notes         text,
  created_by    uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, session_date)
);
CREATE INDEX evaluations_session_date_idx ON evaluations (session_date);

-- MetaTrader accounts the admin sets up for a pilot. The password is stored encrypted.
CREATE TABLE mt_accounts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  label               text NOT NULL,
  platform            text NOT NULL CHECK (platform IN ('MT4', 'MT5')),
  broker              text NOT NULL,
  server              text NOT NULL,
  login               text NOT NULL,
  password_enc        text,
  phase               text NOT NULL DEFAULT 'evaluation' CHECK (phase IN ('evaluation', 'verification', 'funded')),
  status              text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'passed', 'failed', 'paused')),
  currency            text NOT NULL DEFAULT 'USD',
  starting_balance    numeric(14, 2) NOT NULL,
  balance             numeric(14, 2) NOT NULL,
  equity              numeric(14, 2) NOT NULL,
  profit_target_pct   numeric(5, 2) NOT NULL DEFAULT 8,
  max_drawdown_pct    numeric(5, 2) NOT NULL DEFAULT 10,
  daily_drawdown_pct  numeric(5, 2) NOT NULL DEFAULT 5,
  terminal_url        text,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (server, login)
);
CREATE INDEX mt_accounts_user_id_idx ON mt_accounts (user_id);

CREATE TABLE mt_account_snapshots (
  id           bigserial PRIMARY KEY,
  account_id   uuid NOT NULL REFERENCES mt_accounts (id) ON DELETE CASCADE,
  balance      numeric(14, 2) NOT NULL,
  equity       numeric(14, 2) NOT NULL,
  recorded_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mt_account_snapshots_account_idx ON mt_account_snapshots (account_id, recorded_at);
