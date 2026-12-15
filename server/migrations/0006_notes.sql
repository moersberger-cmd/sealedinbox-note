-- Einmal-Notiz: nur Chiffrat, IV und Metadaten. Kein Klartext, kein Schlüssel.
CREATE TABLE notes (
  id                 TEXT PRIMARY KEY,   -- 128 Bit Zufall, hex
  ciphertext         TEXT NOT NULL,      -- base64url, AES-GCM im Browser erzeugt
  iv                 TEXT NOT NULL,      -- base64url, 12 Byte
  salt               TEXT,               -- base64url, 16 Byte, nur mit Passwort
  has_password       INTEGER NOT NULL DEFAULT 0,
  created_at         INTEGER NOT NULL,
  expires_at         INTEGER NOT NULL,
  delete_token_hash  TEXT NOT NULL       -- SHA-256 des Lösch-Tokens
);
CREATE INDEX idx_notes_expires ON notes (expires_at);

-- Rate-Limit wie bei den Adressen: eine Zeile je angelegter Notiz, IP nur als gesalzener Hash.
CREATE TABLE note_erzeugungen (
  ip_hash TEXT NOT NULL,
  zeit    INTEGER NOT NULL
);
CREATE INDEX idx_note_erzeugungen ON note_erzeugungen (ip_hash, zeit);
