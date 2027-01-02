-- PostgreSQL schema for production deployment (see README).
-- The default JSON store implements the same shape for single-instance use.
CREATE TABLE IF NOT EXISTS accounts (
  account_id   TEXT PRIMARY KEY,
  name         TEXT UNIQUE NOT NULL,
  pass_hash    TEXT NOT NULL DEFAULT '',
  friend_code  TEXT UNIQUE NOT NULL,
  character    JSONB,
  character_version INTEGER NOT NULL DEFAULT 0,
  friends      TEXT[] NOT NULL DEFAULT '{}',
  pending_invites TEXT[] NOT NULL DEFAULT '{}',
  sprite       TEXT NOT NULL DEFAULT 'hero-knight',
  x            DOUBLE PRECISION NOT NULL DEFAULT 430,
  y            DOUBLE PRECISION NOT NULL DEFAULT 1010,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS parties (
  party_id   TEXT PRIMARY KEY,
  code       TEXT UNIQUE NOT NULL,
  leader_id  TEXT NOT NULL REFERENCES accounts(account_id),
  member_ids TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS coop_sessions (
  session_id TEXT PRIMARY KEY,
  party_id   TEXT,
  seed       BIGINT NOT NULL,
  victory    BOOLEAN NOT NULL,
  rewards    JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
