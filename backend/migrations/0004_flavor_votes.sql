-- One vote per random browser token. The Worker stores only an HMAC of the token.
CREATE TABLE flavor_votes (
  voter_hash TEXT PRIMARY KEY CHECK (length(voter_hash) = 64),
  flavor_id  TEXT NOT NULL REFERENCES flavors(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_flavor_votes_flavor ON flavor_votes(flavor_id);

