-- Einmal-Notiz mit Passwort: der Server prüft vor dem Löschen einen im Browser abgeleiteten Prüfwert.
-- Gespeichert wird nur SHA-256(verifier); der Prüfwert ist von Schlüssel und Passwort nicht rückrechenbar.
ALTER TABLE notes ADD COLUMN verifier_hash TEXT;
ALTER TABLE notes ADD COLUMN fehlversuche INTEGER NOT NULL DEFAULT 0;
