# SealedInbox one-time note: source code

This is the source code of the one-time note on sealedinbox.eu, in German at <https://sealedinbox.eu/notiz/> and in English at <https://sealedinbox.eu/en/notiz/>. It is an excerpt from a larger service that is not public. The excerpt cannot be run on its own: the server part imports files that are not included (see "What is not included"). German version: [LIESMICH.md](LIESMICH.md).

Only the one-time note is encrypted in the browser. The mailbox part of SealedInbox (temporary email addresses, aliases) is a different feature, its mails are not encrypted in the browser, and its code is not part of this repository.

## How it works

1. **Key.** `browser/notiz-crypto.js`, `neuerSchluessel()`: 32 random bytes (256 bits) from `crypto.getRandomValues`, encoded as base64url. The key goes into the URL fragment, after the `#`, as built in `browser/notiz.js`, function `erzeugen()`: `/n/<id>?lang=..#<key>`. Browsers do not send the fragment to the server.
2. **Encryption (format 2).** `verschluessele()`: the UTF-8 text is padded (`auffuellen()`: one byte `0x80`, then zero bytes up to the next multiple of 1,024 bytes, ISO/IEC 7816-4) and encrypted with AES-256-GCM through WebCrypto, a random 12-byte IV and the additional authenticated data `sealedinbox-notiz-v2`. The text is limited to 10,000 characters (`MAX_ZEICHEN`).
3. **Optional password.** `aesSchluessel()` and `hkdfQuelle()`: PBKDF2-SHA-256 with 600,000 rounds (`PBKDF2_RUNDEN`) and a random 16-byte salt turns the password into 256 bits. These are concatenated with the link key (32 + 32 bytes) and fed into HKDF-SHA-256 (info label `sealedinbox-notiz-v1`), which yields the AES key. Without the link key the password alone does not decrypt.
4. **Verification value.** `pruefwert()`: for password notes the browser derives a second 32-byte value from the same HKDF source with a different info label (`sealednote-verifier-v1`). The server stores only its SHA-256 hash and uses it to decide whether a password attempt was right. The value is derived with its own label, independently of the AES key.
5. **Access value.** `zugriffswert()`: the browser derives a third 32-byte value from the link key alone with HKDF-SHA-256 (info label `sealedinbox-notiz-zugriff-v1`). It is sent when the note is created, and the server stores only its SHA-256 hash (`access_hash`). Reading the status, opening and failed-attempt counting need the matching value. The note ID is part of the URL path and visible to intermediaries; the link key is not. So someone who knows only the ID can neither open nor delete the note nor trigger failed attempts.
6. **Storing.** `server/notes.ts`, `POST /api/notes`: only `application/json` is accepted (otherwise 415). The server checks sizes and formats (format 2: ciphertext length minus the 16-byte tag must be a positive multiple of 1,024), applies the rate limits and inserts the row in one SQL statement. The ID is 128 bits of randomness; a 256-bit delete token is returned once and stored only as a hash. Requests from other origins are refused with 403 by the surrounding service (`src/http-security.ts`, not part of this excerpt).
7. **Reading.** `browser/notiz.js`, function `lesen()`: the read page first calls `POST /api/notes/<id>/status` with the access value. This consumes nothing and only says whether a password is needed and returns the salt and the expiry time. The note is fetched only after a click, with `POST /api/notes/<id>/open`. Without a valid key in the fragment the page fetches nothing.
8. **Opening deletes.** `server/notes.ts`, `/open`: one `DELETE ... RETURNING` statement removes the row and returns the data, but only if the access hash matches and, for password notes, the verification hash matches and fewer than 5 failed attempts have been counted. A wrong or missing access value gets the same answer as a note that does not exist (404), consumes nothing and counts nothing. After a successful open the page removes the fragment from the address bar (`history.replaceState`).
9. **Failed attempts.** With a correct access value, a wrong verification value for a password note increments `fehlversuche` (`UPDATE ... RETURNING`). At 5 (`notizMaxFehlversuche`) the note is deleted.
10. **Expiry.** The sender chooses 1 hour, 24 hours or 7 days (`notizTtlMinuten`, also unread). Expired rows are no longer served (`expires_at > ?`) and are removed by `raeumeNotizenAuf()`, which the full service calls from a scheduled job every minute. That job is not part of this excerpt.
11. **Early deletion.** `DELETE /api/notes/<id>` with the delete token as a bearer token. The page keeps the token in memory. The sender can explicitly save a deletion file containing the ID and token. Anyone with that file can delete the note even after the tab is closed. It contains neither the text nor the reading link. The page checks the file locally and sends the ID and token to the same endpoint only on explicit deletion.

### Legacy notes (removed)

Format 1 (no padding, no additional authenticated data, no access hash) is no longer accepted. The server rejects creation without `format: 2` and an access value, and `status` and `open` only answer to a matching access value, so the note ID alone never suffices. Remaining rows without an access hash are unreachable and are deleted by the cleanup job. `browser/notiz-crypto.js` still contains the old read path for format 1; it has no effect on the server.

## What the server stores

Table `notes` (`server/migrations/0006_notes.sql`, `0007_notes_verifier.sql`, `0008_notes_zugriff_format.sql`):

| Column | Content |
| --- | --- |
| `id` | 128 bits of randomness, hex |
| `ciphertext` | ciphertext, base64url |
| `iv` | 12-byte IV, base64url |
| `salt` | 16-byte salt, only for password notes |
| `has_password` | 0 or 1 |
| `created_at`, `expires_at` | timestamps in milliseconds |
| `delete_token_hash` | SHA-256 of the delete token |
| `verifier_hash` | SHA-256 of the verification value, only for password notes |
| `fehlversuche` | number of failed password attempts |
| `access_hash` | SHA-256 of the access value, NULL for legacy notes |
| `format` | 1 (legacy) or 2 |

Separately, table `note_erzeugungen` holds one row per created note for the rate limit: a salted hash of the IP address (`SHA-256(IP_SALT|ip)`, IPv6 reduced to the /64 prefix) and a timestamp. Rows are removed after 60 minutes. The limits are in `server/config-auszug.ts`: 20 notes per address and hour, 300 per minute in total, 50,000 stored notes.

The server does not store the plaintext, the key or the password. The code does not send them to it: the key stays in the fragment, the plaintext and the password stay in the browser.

## Limits

- Whoever controls how the page is delivered can change the JavaScript and read notes as they are written. Publishing the code does not prevent this.
- Cloudflare terminates TLS for the site and the API. It sees the ciphertext and technical metadata such as IP address, time, note ID and size, but not the key.
- According to Cloudflare, deleted rows can remain for up to 30 days in D1 restore points.
- The ciphertext length reveals the text length only to within 1,024 bytes (format 2). Legacy notes (format 1) reveal it almost exactly.
- Whoever knows only the note ID can read nothing and delete nothing. Whoever has the complete link can read the note, or delete a password note by submitting five wrong passwords.
- Whoever has the complete link and a copy of the database row (ciphertext, salt, verification hash) can try passwords offline. Each guess costs one PBKDF2 run with 600,000 rounds, so a weak password is still weak.
- Creating notes can be slowed down for everyone by using many addresses; the global limits (300 per minute, 50,000 stored) are caps, not protection against that.
- The pages do not pin the scripts with Subresource Integrity. Browser tests showed that WebKit does not verify it for the imported module.
- There has been no independent audit so far.

## Check what the live site serves

The browser files are served unchanged. To compare them with this repository:

```sh
curl -s https://sealedinbox.eu/notiz-crypto.js | shasum -a 256
curl -s https://sealedinbox.eu/notiz.js | shasum -a 256
curl -s https://sealedinbox.eu/pageview.js | shasum -a 256
cat checksums.sha256
```

The hashes must match. This shows only what was delivered for this one request. It does not show what is delivered to someone else, or at another time.

## Files

```
browser/notiz-crypto.js            encryption, key, access value and verification value (WebCrypto)
browser/notiz.js                   page logic for creating and reading (imports /notiz-crypto.js?v=2)
browser/pageview.js                page-view counter, see below
server/notes.ts                    API: create, status, open, delete, cleanup
server/notiz-hilfen.ts             sha256Hex and normalisiereIp
server/config-auszug.ts            excerpt of the service configuration: only the note values
server/env-auszug.ts               excerpt of the Env type: DB and IP_SALT
server/migrations/0006_notes.sql   tables notes and note_erzeugungen
server/migrations/0007_notes_verifier.sql          columns verifier_hash and fehlversuche
server/migrations/0008_notes_zugriff_format.sql    columns access_hash and format
test/crypto.test.mjs               tests for the browser crypto
checksums.sha256                   SHA-256 of the three browser files
```

The page that creates notes (`/notiz/`) loads `pageview.js` from the release build. It sends the page path (never query or hash), the referrer and campaign parameters from the URL to the operator's own counter at adminpanel.moersbergerit.de, only on sealedinbox.eu. It never sends note content. The read page (`/n/…`) does not load it. While a note is created, the counter also receives fixed steps for daily totals. These requests contain no note content, link, key, referrer or visitor identifier.

Tests: `npm test` (Node 20 or newer, no dependencies).

## What is not included

- The rest of the service: mailbox, aliases, build and deployment, configuration, secrets, the HTML pages and their texts.
- Files that `server/notes.ts` imports under other names:
  - `./notiz-hilfen` is `server/notiz-hilfen.ts` (`sha256Hex(text)`: hex-encoded SHA-256 of a string; `normalisiereIp(ip)`: a normalised form of an IPv4 or IPv6 address).
  - `./config` corresponds to `server/config-auszug.ts` (`KONFIG` with the note values and `MIN`, 60,000 ms). Rename it to `config.ts` to use it.
  - `./env` corresponds to `server/env-auszug.ts` (type `Env` with `DB` and `IP_SALT`). Rename it to `env.ts` to use it.
- The surrounding request handler (origin check, response headers) and the scheduled cleanup call.
- The server tests. They live in the private part and run against a database shim that is not part of this excerpt. The behaviour described above is covered there; `test/crypto.test.mjs` here covers the browser side.
- Remarks on migrations 0006 and 0007: `verifier_hash` is the hash of the verification value, and whoever has the link and the database can try passwords offline (PBKDF2, 600,000 rounds). The comments in the migration files are older and shorter than this description; applied migrations are not edited.

## License

MIT, see [LICENSE](LICENSE). Copyright (c) 2026 Marvin Mörsberger (MoersbergerIT).

## Contact

kontakt@moersbergerit.de. Security reports: [SECURITY.md](SECURITY.md).
