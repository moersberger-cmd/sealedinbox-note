/* Einmal-Notiz: Verschlüsselung im Browser (WebCrypto). Der Server bekommt Chiffrat, IV, die Angabe „Passwort ja/nein“, die Frist, einen
   Zugriffswert und bei Passwort-Notizen Salt und Prüfwert. Gespeichert werden vom Zugriffswert und vom Prüfwert nur SHA-256-Hashes;
   Klartext, Schlüssel und Passwort bekommt der Server nie.
   Schlüssel: 256 Bit Zufall, steht nur im URL-Fragment. Optional zusätzlich ein Passwort (PBKDF2),
   beide Teile werden per HKDF zu einem AES-GCM-Schlüssel verbunden.
   Format 2 (neu): Text wird vor dem Verschlüsseln auf ein Vielfaches von 1.024 Byte aufgefüllt, AES-GCM bindet die Version als AAD.
   Format 1 (Altbestand bis 2026-12-19, danach entfernen): ohne Auffüllung, ohne AAD. */
const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });
const INFO = enc.encode("sealedinbox-notiz-v1");
const INFO_PRUEF = enc.encode("sealednote-verifier-v1");
const INFO_ZUGRIFF = enc.encode("sealedinbox-notiz-zugriff-v1");
const AAD_V2 = enc.encode("sealedinbox-notiz-v2");
export const BLOCK = 1024;
export const PBKDF2_RUNDEN = 600000;
export const MAX_ZEICHEN = 10000;

export function toB64u(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64u(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) throw new Error("base64");
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** Dasselbe Passwort in den Unicode-Schreibweisen, die Geräte erzeugen: wie eingegeben, NFC, NFD (ohne Doppelte). */
export function passwortVarianten(passwort) {
  return [...new Set([passwort, passwort.normalize("NFC"), passwort.normalize("NFD")])];
}

export function neuerSchluessel() {
  return toB64u(crypto.getRandomValues(new Uint8Array(32)));
}

async function hkdfQuelle(schluesselB64, passwort, salt) {
  const roh = fromB64u(schluesselB64);
  if (roh.length !== 32) throw new Error("schluessel");
  const pw = await crypto.subtle.importKey("raw", enc.encode(passwort), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_RUNDEN }, pw, 256));
  const ikm = new Uint8Array(64);
  ikm.set(roh, 0);
  ikm.set(bits, 32);
  return crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveKey", "deriveBits"]);
}

async function aesSchluessel(schluesselB64, passwort, salt) {
  if (!passwort) {
    const roh = fromB64u(schluesselB64);
    if (roh.length !== 32) throw new Error("schluessel");
    return crypto.subtle.importKey("raw", roh, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  const hk = await hkdfQuelle(schluesselB64, passwort, salt);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt, info: INFO }, hk,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Prüfwert für Passwort-Notizen: HKDF mit eigenem info-Label, unabhängig vom AES-Schlüssel. 32 Byte, base64url. */
export async function pruefwert(schluesselB64, passwort, salt) {
  const hk = await hkdfQuelle(schluesselB64, passwort, salt);
  return toB64u(new Uint8Array(await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info: INFO_PRUEF }, hk, 256)));
}

/** Zugriffswert: HKDF über den Link-Schlüssel mit eigenem info-Label, unabhängig von AES-Schlüssel und Prüfwert. 32 Byte, base64url.
    Der Server speichert nur seinen SHA-256-Hash; wer nur die Notiz-ID kennt, kann damit nichts abrufen oder löschen. */
export async function zugriffswert(schluesselB64) {
  const roh = fromB64u(schluesselB64);
  if (roh.length !== 32) throw new Error("schluessel");
  const hk = await crypto.subtle.importKey("raw", roh, "HKDF", false, ["deriveBits"]);
  return toB64u(new Uint8Array(await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: INFO_ZUGRIFF }, hk, 256)));
}

/** Prüfwert für den Abruf: wie eingegeben als `verifier`, weitere Unicode-Schreibweisen (NFC/NFD) als `alternativen`.
    Der Server prüft alle in einer Anweisung, ein Fehlversuch zählt dort einmal. */
export async function pruefwerte(schluesselB64, passwort, salt) {
  const alle = await Promise.all(passwortVarianten(passwort).map((p) => pruefwert(schluesselB64, p, salt)));
  return { verifier: alle[0], ...(alle.length > 1 ? { alternativen: alle.slice(1) } : {}) };
}

/** Auffüllen nach ISO/IEC 7816-4: ein Byte 0x80, dann Nullbytes bis zum nächsten Vielfachen von 1.024 Byte. */
export function auffuellen(bytes) {
  const out = new Uint8Array(Math.ceil((bytes.length + 1) / BLOCK) * BLOCK);
  out.set(bytes, 0);
  out[bytes.length] = 0x80;
  return out;
}

/** Entfernt die Auffüllung; wirft, wenn sie fehlerhaft ist. */
export function entfuellen(bytes) {
  if (bytes.length === 0 || bytes.length % BLOCK !== 0) throw new Error("auffuellung");
  let i = bytes.length - 1;
  while (i >= 0 && bytes[i] === 0) i--;
  if (i < 0 || bytes[i] !== 0x80 || bytes.length - i > BLOCK) throw new Error("auffuellung");
  return bytes.subarray(0, i);
}

/** Verschlüsselt Text. Liefert den Anfragekörper für POST /api/notes (ohne ttl) und den Schlüssel fürs Fragment. */
export async function verschluessele(text, passwort = "") {
  return verschluesseleRoh(text, passwort.normalize("NFC")); // Neue Notizen immer in NFC, damit „ü“ von Mac, Windows und Handy gleich zählt.
}

/** Wie verschluessele, aber mit dem Passwort genau wie übergeben (so entstanden Notizen vor der Normalisierung). */
export async function verschluesseleRoh(text, passwort = "") {
  if (!text || [...text].length > MAX_ZEICHEN) throw new Error("laenge");
  const schluessel = neuerSchluessel();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const salt = passwort ? crypto.getRandomValues(new Uint8Array(16)) : null;
  const key = await aesSchluessel(schluessel, passwort, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: AAD_V2 }, key, auffuellen(enc.encode(text))));
  return {
    schluessel,
    koerper: {
      ciphertext: toB64u(ct), iv: toB64u(iv), hasPassword: Boolean(passwort), format: 2, access: await zugriffswert(schluessel),
      ...(salt ? { salt: toB64u(salt), verifier: await pruefwert(schluessel, passwort, salt) } : {}),
    },
  };
}

/** Entschlüsselt die Antwort von POST /api/notes/:id/open. Wirft bei falschem Schlüssel oder Passwort. */
export async function entschluessele(antwort, schluessel, passwort = "") {
  if (antwort.hasPassword) {
    // Bestehende Notizen wurden mit dem Passwort so abgeleitet, wie das Gerät es lieferte (NFC oder NFD): alle Schreibweisen probieren.
    let fehler;
    for (const variante of passwortVarianten(passwort)) {
      try { return await entschluesseleMit(antwort, schluessel, variante); } catch (e) { fehler = e; }
    }
    throw fehler;
  }
  return entschluesseleMit(antwort, schluessel, "");
}

async function entschluesseleMit(antwort, schluessel, passwort) {
  const salt = antwort.salt ? fromB64u(antwort.salt) : null;
  const key = await aesSchluessel(schluessel, antwort.hasPassword ? passwort : "", salt);
  const format = antwort.format === undefined || antwort.format === null ? 1 : antwort.format; // Altbestand bis 2026-12-19, danach entfernen
  if (format !== 1 && format !== 2) throw new Error("format");
  const algo = format === 2 ? { name: "AES-GCM", iv: fromB64u(antwort.iv), additionalData: AAD_V2 } : { name: "AES-GCM", iv: fromB64u(antwort.iv) };
  const klar = new Uint8Array(await crypto.subtle.decrypt(algo, key, fromB64u(antwort.ciphertext)));
  return dec.decode(format === 2 ? entfuellen(klar) : klar);
}
