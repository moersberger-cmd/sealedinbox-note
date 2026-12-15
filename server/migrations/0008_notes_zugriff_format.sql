-- Einmal-Notiz: Zugriffswert und Format.
-- access_hash: SHA-256 eines im Browser aus dem Link-Schlüssel abgeleiteten Zugriffswerts. NULL bei Notizen, die vor dieser
-- Migration oder mit altem Skript angelegt wurden (Altbestand bis 2026-12-19, danach entfernen).
-- format: 1 = ohne Auffüllung (Altbestand), 2 = Auffüllung auf Vielfache von 1.024 Byte, AES-GCM mit zusätzlichen authentifizierten Daten.
ALTER TABLE notes ADD COLUMN access_hash TEXT;
ALTER TABLE notes ADD COLUMN format INTEGER NOT NULL DEFAULT 1;
