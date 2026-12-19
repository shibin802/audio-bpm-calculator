CREATE TABLE shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT, created_at TEXT, request_key TEXT UNIQUE);
CREATE TABLE shipsite_events (id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT, sid TEXT);
CREATE INDEX event_time ON shipsite_events(occurred_at);
CREATE TABLE contact_limits (bucket TEXT PRIMARY KEY, count INTEGER, expires INTEGER);
