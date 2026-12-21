CREATE TABLE google_users (id TEXT PRIMARY KEY, subject TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL);
CREATE TABLE google_flows (state TEXT PRIMARY KEY, browser TEXT NOT NULL, nonce TEXT NOT NULL, origin TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE google_sessions (digest TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES google_users(id), expires INTEGER NOT NULL);
CREATE INDEX google_sessions_expiry ON google_sessions(expires);
CREATE INDEX google_flows_expiry ON google_flows(expires);
