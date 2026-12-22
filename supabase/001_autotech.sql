-- Isolated AutoTech tables. Does not modify Insight's tables, users or policies.
create schema if not exists autotech_private;
revoke all on schema autotech_private from public, anon, authenticated;

create table if not exists autotech_private.cards (
  id text not null,
  rev integer not null check (rev >= 0),
  body jsonb not null,
  primary key (id, rev),
  check (body->>'id' is not distinct from id and body->>'rev' is not distinct from rev::text)
);
create table if not exists autotech_private.attachments (
  id text primary key,
  mime text not null,
  payload bytea not null,
  check (octet_length(payload) between 1 and 12582912)
);
create table if not exists autotech_private.accounts (
  email text primary key check (email = lower(email) and length(email) between 3 and 254),
  password_hash text not null,
  role text not null check (role in ('admin','reader')),
  active boolean not null default true
);
create unique index if not exists autotech_one_admin on autotech_private.accounts (role) where role='admin';
create table if not exists autotech_private.invites (
  email text primary key check (email = lower(email) and length(email) between 3 and 254),
  token_hash text not null,
  expires_at timestamptz not null
);
create table if not exists autotech_private.sessions (
  token_hash text primary key,
  email text not null references autotech_private.accounts(email) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists autotech_private.attempts (
  actor text primary key,
  since timestamptz not null,
  attempts integer not null
);
revoke all on all tables in schema autotech_private from public, anon, authenticated;
alter table autotech_private.accounts enable row level security;
alter table autotech_private.invites enable row level security;
alter table autotech_private.sessions enable row level security;
alter table autotech_private.attempts enable row level security;
alter table autotech_private.cards enable row level security;
alter table autotech_private.attachments enable row level security;
