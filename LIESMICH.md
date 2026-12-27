# SealedInbox Einmal-Notiz: Quelltext

Dies ist der Quelltext der Einmal-Notiz auf sealedinbox.eu, auf Deutsch unter <https://sealedinbox.eu/notiz/> und auf Englisch unter <https://sealedinbox.eu/en/notiz/>. Er ist ein Auszug aus einem größeren Dienst, der nicht öffentlich ist. Der Auszug ist nicht eigenständig lauffähig: Der Server-Teil importiert Dateien, die nicht enthalten sind (siehe „Was nicht enthalten ist“). Englische Fassung: [README.md](README.md).

Nur die Einmal-Notiz wird im Browser verschlüsselt. Der Postfach-Teil von SealedInbox (temporäre E-Mail-Adressen, Aliase) ist eine andere Funktion, seine Mails sind nicht im Browser verschlüsselt, und sein Code gehört nicht zu diesem Repository.

## Ablauf

1. **Schlüssel.** `browser/notiz-crypto.js`, `neuerSchluessel()`: 32 Zufallsbytes (256 Bit) aus `crypto.getRandomValues`, base64url-kodiert. Der Schlüssel steht im URL-Fragment hinter dem `#`, gebaut in `browser/notiz.js`, Funktion `erzeugen()`: `/n/<Kennung>?lang=..#<Schlüssel>`. Browser senden das Fragment nicht an den Server.
2. **Verschlüsselung (Format 2).** `verschluessele()`: Der UTF-8-Text wird aufgefüllt (`auffuellen()`: ein Byte `0x80`, dann Nullbytes bis zum nächsten Vielfachen von 1.024 Byte, ISO/IEC 7816-4) und mit AES-256-GCM über WebCrypto verschlüsselt, mit zufälligem 12-Byte-IV und den zusätzlichen authentifizierten Daten `sealedinbox-notiz-v2`. Der Text ist auf 10.000 Zeichen begrenzt (`MAX_ZEICHEN`).
3. **Optionales Passwort.** `aesSchluessel()` und `hkdfQuelle()`: PBKDF2-SHA-256 mit 600.000 Runden (`PBKDF2_RUNDEN`) und einem zufälligen 16-Byte-Salt macht aus dem Passwort 256 Bit. Diese werden mit dem Link-Schlüssel aneinandergehängt (32 + 32 Byte) und in HKDF-SHA-256 gegeben (info-Label `sealedinbox-notiz-v1`), daraus entsteht der AES-Schlüssel. Das Passwort allein entschlüsselt ohne den Link-Schlüssel nichts.
4. **Prüfwert.** `pruefwert()`: Bei Passwort-Notizen leitet der Browser aus derselben HKDF-Quelle mit einem anderen info-Label (`sealednote-verifier-v1`) einen zweiten 32-Byte-Wert ab. Der Server speichert nur dessen SHA-256-Hash und entscheidet damit, ob ein Passwortversuch richtig war. Der Wert wird mit eigenem Label abgeleitet, unabhängig vom AES-Schlüssel.
5. **Zugriffswert.** `zugriffswert()`: Der Browser leitet aus dem Link-Schlüssel allein mit HKDF-SHA-256 (info-Label `sealedinbox-notiz-zugriff-v1`) einen dritten 32-Byte-Wert ab. Er wird beim Anlegen mitgeschickt, der Server speichert nur seinen SHA-256-Hash (`access_hash`). Statusabfrage, Abruf und das Zählen von Fehlversuchen brauchen den passenden Wert. Die Notiz-Kennung steht im URL-Pfad und ist für Zwischenstellen sichtbar, der Link-Schlüssel nicht. Wer nur die Kennung kennt, kann die Notiz deshalb weder abrufen noch löschen noch Fehlversuche auslösen.
6. **Speichern.** `server/notes.ts`, `POST /api/notes`: Angenommen wird nur `application/json` (sonst 415). Der Server prüft Größen und Formate (Format 2: Chiffratlänge minus 16 Byte Tag muss ein positives Vielfaches von 1.024 sein), wendet die Limits an und legt die Zeile in einer SQL-Anweisung an. Die Kennung hat 128 Bit Zufall; ein Lösch-Token mit 256 Bit wird einmal zurückgegeben und nur als Hash gespeichert. Anfragen von fremden Ursprüngen weist der umgebende Dienst mit 403 ab (`src/http-security.ts`, nicht Teil dieses Auszugs).
7. **Lesen.** `browser/notiz.js`, Funktion `lesen()`: Die Leseseite ruft zuerst `POST /api/notes/<Kennung>/status` mit dem Zugriffswert auf. Das verbraucht nichts, sagt nur, ob ein Passwort nötig ist, und liefert den Salt und den Ablaufzeitpunkt. Abgerufen wird die Notiz erst nach einem Klick, mit `POST /api/notes/<Kennung>/open`. Ohne gültigen Schlüssel im Fragment ruft die Seite nichts ab.
8. **Abruf löscht.** `server/notes.ts`, `/open`: Eine einzige Anweisung `DELETE ... RETURNING` entfernt die Zeile und liefert die Daten, aber nur, wenn der Zugriffs-Hash passt und, bei Passwort-Notizen, der Hash des Prüfwerts passt und weniger als 5 Fehlversuche gezählt sind. Ein falscher oder fehlender Zugriffswert bekommt dieselbe Antwort wie eine nicht vorhandene Notiz (404), verbraucht nichts und zählt nichts. Nach erfolgreichem Abruf entfernt die Seite das Fragment aus der Adresszeile (`history.replaceState`).
9. **Fehlversuche.** Bei richtigem Zugriffswert erhöht ein falscher Prüfwert einer Passwort-Notiz `fehlversuche` (`UPDATE ... RETURNING`). Bei 5 (`notizMaxFehlversuche`) wird die Notiz gelöscht.
10. **Ablauf.** Die Absenderin oder der Absender wählt 1 Stunde, 24 Stunden oder 7 Tage (`notizTtlMinuten`, auch ungelesen). Abgelaufene Zeilen werden nicht mehr ausgeliefert (`expires_at > ?`) und von `raeumeNotizenAuf()` entfernt, die der gesamte Dienst jede Minute aus einem Zeitplan aufruft. Dieser Zeitplan gehört nicht zum Auszug.
11. **Vorzeitig löschen.** `DELETE /api/notes/<Kennung>` mit dem Lösch-Token als Bearer-Token. Die Seite hält das Token im Arbeitsspeicher. Nur auf Wunsch speichert der Ersteller einen Löschbeleg mit Kennung und Token als Textdatei. Wer die Datei hat, kann die Notiz auch nach Schließen des Tabs löschen. Der Beleg enthält weder Text noch Leselink. Die Seite prüft die Datei lokal und sendet erst auf ausdrücklichen Löschbefehl Kennung und Token an dieselbe Schnittstelle.

### Altbestand (abgeschaltet)

Format 1 (keine Auffüllung, keine zusätzlichen authentifizierten Daten, kein Zugriffs-Hash) wird nicht mehr angenommen. Der Server weist das Anlegen ohne `format: 2` und Zugriffswert ab, und `status` und `open` antworten nur auf einen passenden Zugriffswert: Die Kennung allein genügt nie. Verbleibende Zeilen ohne Zugriffs-Hash sind nicht abrufbar und werden vom Aufräumauftrag gelöscht. `browser/notiz-crypto.js` enthält noch den alten Lesepfad für Format 1; auf den Server hat er keine Wirkung.

## Was der Server speichert

Tabelle `notes` (`server/migrations/0006_notes.sql`, `0007_notes_verifier.sql`, `0008_notes_zugriff_format.sql`):

| Spalte | Inhalt |
| --- | --- |
| `id` | 128 Bit Zufall, hex |
| `ciphertext` | Chiffrat, base64url |
| `iv` | 12-Byte-IV, base64url |
| `salt` | 16-Byte-Salt, nur bei Passwort-Notizen |
| `has_password` | 0 oder 1 |
| `created_at`, `expires_at` | Zeitpunkte in Millisekunden |
| `delete_token_hash` | SHA-256 des Lösch-Tokens |
| `verifier_hash` | SHA-256 des Prüfwerts, nur bei Passwort-Notizen |
| `fehlversuche` | Zahl der falschen Passwortversuche |
| `access_hash` | SHA-256 des Zugriffswerts, bei Altbestand NULL |
| `format` | 1 (Altbestand) oder 2 |

Getrennt davon enthält die Tabelle `note_erzeugungen` je angelegter Notiz eine Zeile für das Limit: einen gesalzenen Hash der IP-Adresse (`SHA-256(IP_SALT|ip)`, IPv6 auf das /64-Präfix gekürzt) und einen Zeitpunkt. Die Zeilen werden nach 60 Minuten entfernt. Die Limits stehen in `server/config-auszug.ts`: 20 Notizen je Adresse und Stunde, 300 je Minute insgesamt, 50.000 gespeicherte Notizen.

Der Server speichert weder Klartext noch Schlüssel noch Passwort. Der Code schickt sie ihm auch nicht: Der Schlüssel bleibt im Fragment, Klartext und Passwort bleiben im Browser.

## Grenzen

- Wer die Auslieferung der Seite kontrolliert, kann das JavaScript ändern und Notizen beim Schreiben mitlesen. Die Veröffentlichung des Codes verhindert das nicht.
- Cloudflare beendet TLS für Seite und Schnittstelle. Es sieht das Chiffrat und technische Metadaten wie IP-Adresse, Zeitpunkt, Notiz-Kennung und Größe, aber nicht den Schlüssel.
- Gelöschte Zeilen können laut Cloudflare bis zu 30 Tage in Wiederherstellungspunkten von D1 liegen.
- Die Chiffratlänge verrät die Textlänge nur auf 1.024 Byte genau (Format 2). Das alte Format 1 verriet sie fast genau; der Dienst nimmt es nicht mehr an.
- Wer nur die Notiz-Kennung kennt, kann nichts lesen und nichts löschen. Wer den vollständigen Link hat, kann die Notiz lesen oder eine Passwort-Notiz mit fünf falschen Passwörtern löschen.
- Wer den vollständigen Link und eine Kopie der Datenbankzeile (Chiffrat, Salt, Hash des Prüfwerts) hat, kann Passwörter offline durchprobieren. Jeder Versuch kostet einen PBKDF2-Durchlauf mit 600.000 Runden; ein schwaches Passwort bleibt schwach.
- Das Anlegen lässt sich für alle ausbremsen, indem jemand viele Adressen nutzt; die globalen Obergrenzen (300 je Minute, 50.000 gespeichert) sind Deckel, kein Schutz dagegen.
- Die Seiten nageln die Skripte nicht per Subresource Integrity fest. Browsertests zeigten, dass WebKit sie beim importierten Modul nicht prüft.
- Eine unabhängige Prüfung (Audit) gab es bisher nicht.

## Nachprüfen, was die Live-Seite ausliefert

Die Browser-Dateien werden unverändert ausgeliefert. So vergleichen Sie sie mit diesem Repository:

```sh
curl -s https://sealedinbox.eu/notiz-crypto.js | shasum -a 256
curl -s https://sealedinbox.eu/notiz.js | shasum -a 256
curl -s https://sealedinbox.eu/pageview.js | shasum -a 256
cat checksums.sha256
```

Die Prüfsummen müssen übereinstimmen. Die Prüfung zeigt nur, was bei diesem einen Abruf ausgeliefert wurde. Sie zeigt nicht, was jemand anderem oder zu einem anderen Zeitpunkt ausgeliefert wird.

## Dateien

```
browser/notiz-crypto.js            Verschlüsselung, Schlüssel, Zugriffswert und Prüfwert (WebCrypto)
browser/notiz.js                   Seitenlogik zum Erzeugen und Lesen (importiert /notiz-crypto.js?v=2)
browser/pageview.js                Seitenaufruf-Zähler, siehe unten
server/notes.ts                    Schnittstelle: anlegen, Status, abrufen, löschen, aufräumen
server/notiz-hilfen.ts             sha256Hex und normalisiereIp
server/config-auszug.ts            Auszug aus der Konfiguration des Dienstes: nur die Werte der Einmal-Notiz
server/env-auszug.ts               Auszug aus dem Typ Env: DB und IP_SALT
server/migrations/0006_notes.sql   Tabellen notes und note_erzeugungen
server/migrations/0007_notes_verifier.sql          Spalten verifier_hash und fehlversuche
server/migrations/0008_notes_zugriff_format.sql    Spalten access_hash und format
test/crypto.test.mjs               Tests der Browser-Kryptografie
checksums.sha256                   SHA-256 der drei Browser-Dateien
```

Die Seite zum Erzeugen (`/notiz/`) lädt `pageview.js` aus dem Release-Build. Es sendet den Seitenpfad (nie Query oder Hash), den Referrer und Kampagnenparameter aus der URL an den eigenen Zähler des Betreibers unter adminpanel.moersbergerit.de, nur auf sealedinbox.eu. Notizinhalte sendet es nie. Die Leseseite (`/n/…`) lädt es nicht. Beim Erstellen übermittelt der Zähler zusätzlich feste Schritte für die Tagesstatistik. Diese Meldungen enthalten weder Notizinhalt, Link, Schlüssel, Referrer noch Besucherkennung.

Tests: `npm test` (Node 20 oder neuer, keine Abhängigkeiten).

## Was nicht enthalten ist

- Der übrige Dienst: Postfach, Aliase, Build und Auslieferung, Konfiguration, Geheimnisse, die HTML-Seiten und ihre Texte.
- Dateien, die `server/notes.ts` unter anderem Namen importiert:
  - `./notiz-hilfen` ist `server/notiz-hilfen.ts` (`sha256Hex(text)`: hexkodierter SHA-256 einer Zeichenkette; `normalisiereIp(ip)`: eine vereinheitlichte Schreibweise einer IPv4- oder IPv6-Adresse).
  - `./config` entspricht `server/config-auszug.ts` (`KONFIG` mit den Werten der Notiz und `MIN`, 60.000 ms). Zum Verwenden in `config.ts` umbenennen.
  - `./env` entspricht `server/env-auszug.ts` (Typ `Env` mit `DB` und `IP_SALT`). Zum Verwenden in `env.ts` umbenennen.
- Der umgebende Request-Handler (Ursprungsprüfung, Antwort-Kopfzeilen) und der Aufruf der geplanten Bereinigung.
- Die Server-Tests. Sie liegen im privaten Teil und laufen gegen eine Datenbank-Nachbildung, die nicht zu diesem Auszug gehört. Das oben beschriebene Verhalten ist dort abgedeckt; `test/crypto.test.mjs` deckt hier die Browser-Seite ab.
- Ergänzung zu den Migrationen 0006 und 0007: `verifier_hash` ist der Hash des Prüfwerts, und wer Link und Datenbank hat, kann Passwörter offline durchprobieren (PBKDF2, 600.000 Runden). Die Kommentare in den Migrationsdateien sind älter und kürzer als diese Beschreibung; angewendete Migrationen werden nicht geändert.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Copyright (c) 2026 Marvin Mörsberger (MoersbergerIT).

## Kontakt

kontakt@moersbergerit.de. Sicherheitsmeldungen: [SECURITY.md](SECURITY.md).
