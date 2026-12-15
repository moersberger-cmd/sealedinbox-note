import { test } from "node:test";
import assert from "node:assert/strict";
import {
  verschluessele, entschluessele, fromB64u, neuerSchluessel, pruefwert, zugriffswert, auffuellen, entfuellen, MAX_ZEICHEN,
} from "../browser/notiz-crypto.js";

test("Hin und zurück ohne Passwort", async () => {
  const { schluessel, koerper } = await verschluessele("Hallo Welt, äöü € 😀");
  assert.equal(koerper.hasPassword, false);
  assert.equal(koerper.format, 2);
  assert.equal(koerper.salt, undefined);
  assert.equal(koerper.verifier, undefined);
  assert.equal(await entschluessele(koerper, schluessel), "Hallo Welt, äöü € 😀");
});

test("Hin und zurück mit Passwort", async () => {
  const { schluessel, koerper } = await verschluessele("geheim", "korrektes Passwort");
  assert.equal(koerper.hasPassword, true);
  assert.equal(await entschluessele(koerper, schluessel, "korrektes Passwort"), "geheim");
});

test("Falsches Passwort wirft", async () => {
  const { schluessel, koerper } = await verschluessele("geheim", "korrektes Passwort");
  await assert.rejects(entschluessele(koerper, schluessel, "falsches Passwort"));
  await assert.rejects(entschluessele(koerper, schluessel, ""));
});

test("Falscher Schlüssel wirft", async () => {
  const { koerper } = await verschluessele("geheim");
  await assert.rejects(entschluessele(koerper, neuerSchluessel()));
});

test("Veränderter Chiffrat wirft", async () => {
  const { schluessel, koerper } = await verschluessele("geheim");
  const bytes = fromB64u(koerper.ciphertext);
  bytes[0] ^= 1;
  const veraendert = { ...koerper, ciphertext: Buffer.from(bytes).toString("base64url") };
  await assert.rejects(entschluessele(veraendert, schluessel));
});

test("Länge über 10.000 Zeichen wirft, genau 10.000 geht", async () => {
  assert.equal(MAX_ZEICHEN, 10000);
  await assert.rejects(verschluessele("a".repeat(10001)));
  await assert.rejects(verschluessele(""));
  const { schluessel, koerper } = await verschluessele("a".repeat(10000));
  assert.equal((await entschluessele(koerper, schluessel)).length, 10000);
});

test("Größen: Schlüssel 32 Byte, IV 12 Byte, Salt 16 Byte, Prüfwert 32 Byte, Zugriffswert 32 Byte", async () => {
  const { schluessel, koerper } = await verschluessele("x", "pw");
  assert.equal(fromB64u(schluessel).length, 32);
  assert.equal(fromB64u(koerper.iv).length, 12);
  assert.equal(fromB64u(koerper.salt).length, 16);
  assert.equal(fromB64u(koerper.verifier).length, 32);
  assert.equal(fromB64u(koerper.access).length, 32);
  assert.equal(await pruefwert(schluessel, "pw", fromB64u(koerper.salt)), koerper.verifier);
  assert.equal(await zugriffswert(schluessel), koerper.access);
});

test("Zugriffswert hängt nur vom Schlüssel ab und unterscheidet sich vom Prüfwert", async () => {
  const s1 = "A".repeat(43);
  const z = await zugriffswert(s1);
  assert.equal(await zugriffswert(s1), z);
  assert.notEqual(await zugriffswert("B".repeat(43)), z);
  assert.notEqual(await pruefwert(s1, "pw", new Uint8Array(16)), z);
  await assert.rejects(zugriffswert("kurz"));
});

test("Chiffratlängen sind stufig: Vielfache von 1.024 Byte plus 16 Byte Tag", async () => {
  for (const [n, erwartet] of [[1, 1040], [1023, 1040], [1024, 2064], [2047, 2064], [2048, 3088]]) {
    const { koerper } = await verschluessele("a".repeat(n));
    assert.equal(fromB64u(koerper.ciphertext).length, erwartet, `${n} Zeichen`);
  }
});

test("Auffüllung: Hin und zurück, fehlerhafte Auffüllung wirft", () => {
  assert.deepEqual(entfuellen(auffuellen(new Uint8Array([1, 2, 3]))), new Uint8Array([1, 2, 3]));
  assert.equal(auffuellen(new Uint8Array(1023)).length, 1024);
  assert.equal(auffuellen(new Uint8Array(1024)).length, 2048);
  assert.throws(() => entfuellen(new Uint8Array(1024)));
  assert.throws(() => entfuellen(new Uint8Array(1000)));
  assert.throws(() => entfuellen(new Uint8Array(0)));
});

test("Format 2 ist an die zusätzlichen authentifizierten Daten gebunden", async () => {
  const { schluessel, koerper } = await verschluessele("geheim");
  await assert.rejects(entschluessele({ ...koerper, format: 1 }, schluessel));
  await assert.rejects(entschluessele({ ...koerper, format: 3 }, schluessel));
});

test("Format 1 (Altbestand) bleibt lesbar", async () => {
  const roh = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", roh, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode("alt")));
  const b64 = (b) => Buffer.from(b).toString("base64url");
  assert.equal(await entschluessele({ ciphertext: b64(ct), iv: b64(iv), hasPassword: false, salt: null }, b64(roh)), "alt");
});
