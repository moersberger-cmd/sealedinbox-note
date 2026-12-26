import { normalisiereIp, sha256Hex } from "./notiz-hilfen";
import { KONFIG, MIN } from "./config";
import type { Env } from "./env";

function json(daten: unknown, status = 200): Response {
  return new Response(JSON.stringify(daten), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
const fehler = (status: number, code: string) => json({ fehler: code }, status);

const B64URL = /^[A-Za-z0-9_-]+$/;
const ID = /^[a-f0-9]{32}$/;

/** Dekodierte Länge einer base64url-Zeichenkette ohne Padding, oder -1 bei ungültiger Form. */
function b64urlLaenge(s: unknown): number {
  if (typeof s !== "string" || !s || !B64URL.test(s) || s.length % 4 === 1) return -1;
  return Math.floor((s.length * 3) / 4);
}

function hex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Nur JSON ist erlaubt. Ohne Content-Type-Kopf nur dort, wo der Altbestand (alte Tabs) keinen Körper sendet. */
const istJson = (req: Request) => /^application\/json(\s*;|$)/i.test(req.headers.get("content-type") ?? "");

async function leseJson(req: Request): Promise<Record<string, unknown> | null> {
  const laenge = Number(req.headers.get("content-length") ?? 0);
  if (laenge > 100_000) return null;
  const text = await req.text();
  if (text.length > 100_000) return null;
  try {
    const wert: unknown = JSON.parse(text);
    return wert && typeof wert === "object" && !Array.isArray(wert) ? (wert as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Einmal-Notiz-API. Gibt null zurück, wenn der Pfad nicht zu den Notizen gehört. */
export async function behandleNotizen(req: Request, env: Env, jetzt = Date.now()): Promise<Response | null> {
  const pfad = new URL(req.url).pathname.replace(/\/+$/, "");

  if (pfad === "/api/notes") {
    if (req.method !== "POST") return fehler(405, "methode");
    if (!istJson(req)) return fehler(415, "nur_json");
    const body = await leseJson(req);
    if (!body) return fehler(400, "ungueltig");
    const ttlMin = typeof body.ttl === "string" && Object.hasOwn(KONFIG.notizTtlMinuten, body.ttl)
      ? KONFIG.notizTtlMinuten[body.ttl as keyof typeof KONFIG.notizTtlMinuten] : 0;
    const mitPasswort = body.hasPassword === true;
    const ctLaenge = b64urlLaenge(body.ciphertext);
    if (!ttlMin || (body.hasPassword !== true && body.hasPassword !== false)) return fehler(400, "ungueltig");
    if (ctLaenge > KONFIG.notizMaxChiffratBytes) return fehler(413, "zu_gross");
    if (ctLaenge < 17 || b64urlLaenge(body.iv) !== 12) return fehler(400, "ungueltig");
    // Nur Format 2: Auffüllung und Zugriffswert sind Pflicht. Format 1 (ohne beides) nimmt der Dienst seit dem Stichtag 2026-12-19 nicht mehr an.
    if (body.format !== 2) return fehler(400, "ungueltig");
    // Auffüllung auf Vielfache von 1.024 Byte plus 16 Byte GCM-Tag: Die Chiffratlänge verrät den Text nur auf 1.024 Byte genau.
    if ((ctLaenge - 16) <= 0 || (ctLaenge - 16) % 1024 !== 0) return fehler(400, "ungueltig");
    if (b64urlLaenge(body.access) !== 32) return fehler(400, "ungueltig");
    if (mitPasswort ? b64urlLaenge(body.salt) !== 16 : body.salt !== undefined && body.salt !== null) return fehler(400, "ungueltig");
    // Prüfwert nur bei Passwort-Notizen (32 Byte); der Server speichert nur seinen Hash.
    if (mitPasswort ? b64urlLaenge(body.verifier) !== 32 : body.verifier !== undefined && body.verifier !== null) return fehler(400, "ungueltig");

    const roh = req.headers.get("cf-connecting-ip");
    const ip = roh ? normalisiereIp(roh) : "lokal";
    const ipHash = await sha256Hex(`${env.IP_SALT}|${ip}`);
    const id = hex(16);
    const loeschToken = hex(32);
    const laeuftAb = jetzt + ttlMin * MIN;
    // Prüfung und Insert in einer Anweisung, Zähler im selben Batch.
    const [insert] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO notes (id, ciphertext, iv, salt, has_password, created_at, expires_at, delete_token_hash, verifier_hash, access_hash, format)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE (SELECT COUNT(*) FROM note_erzeugungen WHERE ip_hash = ? AND zeit > ?) < ?
          AND (SELECT COUNT(*) FROM note_erzeugungen WHERE zeit > ?) < ?
          AND (SELECT COUNT(*) FROM notes) < ?`)
        .bind(id, body.ciphertext, body.iv, mitPasswort ? body.salt : null, mitPasswort ? 1 : 0, jetzt, laeuftAb,
          await sha256Hex(loeschToken), mitPasswort ? await sha256Hex(body.verifier as string) : null,
          await sha256Hex(body.access as string), 2, ipHash, jetzt - 60 * MIN, KONFIG.notizenJeIpUndStunde,
          jetzt - MIN, KONFIG.notizenGesamtJeMinute, KONFIG.notizenMaxGespeichert),
      env.DB.prepare("INSERT INTO note_erzeugungen (ip_hash, zeit) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM notes WHERE id = ?)")
        .bind(ipHash, jetzt, id),
    ]);
    if (insert.meta.changes !== 1) {
      // Die Grenze je Anschluss liegt bei der Nutzerin; ein volles oder überlastetes System nicht: eigener Fehler, damit die Seite es sagen kann.
      const eigene = await env.DB.prepare("SELECT COUNT(*) AS n FROM note_erzeugungen WHERE ip_hash = ? AND zeit > ?")
        .bind(ipHash, jetzt - 60 * MIN).first<{ n: number }>();
      return (eigene?.n ?? 0) >= KONFIG.notizenJeIpUndStunde ? fehler(429, "zu_viele_notizen") : fehler(503, "dienst_ausgelastet");
    }
    return json({ id, deleteToken: loeschToken, laeuftAb }, 201);
  }

  const m = /^\/api\/notes\/([^/]+)(\/open|\/status)?$/.exec(pfad);
  if (!m) return null;
  const id = m[1];
  const nichtDa = () => fehler(404, "nicht_verfuegbar");

  // Reiner Lesezugriff ohne Verbrauch: sagt nur, ob ein Passwort nötig ist, und liefert den Salt. Für Notizen mit Zugriffswert
  // nur mit passendem Wert (POST); sonst sieht von außen jede Notiz gleich aus wie eine nicht vorhandene.
  if (m[2] === "/status") {
    if (req.method !== "GET" && req.method !== "POST") return fehler(405, "methode");
    if (!ID.test(id)) return nichtDa();
    let aHash: string | null = null;
    if (req.method === "POST") {
      const ct = req.headers.get("content-type");
      if (ct !== null && !istJson(req)) return fehler(415, "nur_json");
      const body = await leseJson(req);
      if (body && b64urlLaenge(body.access) === 32) aHash = await sha256Hex(body.access as string);
    }
    const z = await env.DB.prepare("SELECT has_password, salt, format, expires_at FROM notes WHERE id = ? AND expires_at > ? AND access_hash = ?")
      .bind(id, jetzt, aHash).first<{ has_password: number; salt: string | null; format: number; expires_at: number }>();
    // Der Salt ist nicht geheim; der Browser braucht ihn, um vor dem Abruf den Prüfwert abzuleiten. Den Ablaufzeitpunkt zeigt die
    // Leseseite, damit die Empfängerin weiß, bis wann die Notiz lesbar ist (nur mit passendem Zugriffswert, wie die übrigen Angaben).
    return z ? json({ hasPassword: z.has_password === 1, salt: z.salt, format: z.format, laeuftAb: z.expires_at }) : nichtDa();
  }

  // Abrufen und Löschen in einer atomaren Anweisung.
  if (m[2] === "/open") {
    if (req.method !== "POST") return fehler(405, "methode");
    if (!ID.test(id)) return nichtDa();
    // Altbestand (alte Tabs) sendet keinen Körper und keinen Content-Type-Kopf; ein anderer Typ wird abgewiesen.
    const ct = req.headers.get("content-type");
    if (ct !== null && !istJson(req)) return fehler(415, "nur_json");
    const body = await leseJson(req);
    const verifier = body && b64urlLaenge(body.verifier) === 32 ? (body.verifier as string) : null;
    const vHash = verifier ? await sha256Hex(verifier) : null;
    // Der Browser kann dasselbe Passwort in bis zu zwei weiteren Unicode-Schreibweisen (NFC/NFD) anbieten. Alle Werte prüft
    // dieselbe Anweisung; ein Fehlversuch zählt dadurch nur einmal.
    const alternativen = verifier && Array.isArray(body?.alternativen) ? (body!.alternativen as unknown[]).slice(0, 2).filter((v): v is string => b64urlLaenge(v) === 32) : [];
    const vHashes = [vHash ?? "", ...(await Promise.all(alternativen.map(sha256Hex)))];
    while (vHashes.length < 3) vHashes.push(vHashes[0]);
    const aHash = body && b64urlLaenge(body.access) === 32 ? await sha256Hex(body.access as string) : null;
    // Löschen nur mit passendem Zugriffswert und, wenn die Notiz ein Passwort hat, mit passendem Prüfwert (Hash-Vergleich in SQL).
    // Ohne passenden Zugriffswert wird nichts verbraucht und nichts gezählt. Die Kennung allein genügt nie.
    const z = await env.DB.prepare(`DELETE FROM notes WHERE id = ? AND expires_at > ?
      AND access_hash = ?
      AND (has_password = 0 OR (verifier_hash IN (?, ?, ?) AND fehlversuche < ?))
      RETURNING ciphertext, iv, salt, has_password, format`)
      .bind(id, jetzt, aHash, ...vHashes, KONFIG.notizMaxFehlversuche).first<{ ciphertext: string; iv: string; salt: string | null; has_password: number; format: number }>();
    if (z) return json({ ciphertext: z.ciphertext, iv: z.iv, salt: z.salt, hasPassword: z.has_password === 1, format: z.format });
    if (!vHash) {
      // Kein (gültiger) Prüfwert: nichts verbrauchen, nur sagen, dass er fehlt.
      const da = await env.DB.prepare("SELECT 1 AS x FROM notes WHERE id = ? AND expires_at > ? AND has_password = 1 AND access_hash = ?")
        .bind(id, jetzt, aHash).first();
      return da ? fehler(400, "verifier") : nichtDa();
    }
    // Falscher Prüfwert bei einer Passwort-Notiz: Fehlversuch zählen, nach dem letzten löschen.
    const f = await env.DB.prepare(`UPDATE notes SET fehlversuche = fehlversuche + 1
      WHERE id = ? AND expires_at > ? AND has_password = 1 AND access_hash = ?
        AND verifier_hash NOT IN (?, ?, ?) AND fehlversuche < ?
      RETURNING fehlversuche`).bind(id, jetzt, aHash, ...vHashes, KONFIG.notizMaxFehlversuche).first<{ fehlversuche: number }>();
    if (!f) {
      // Limit schon erreicht (z. B. parallele Fehlversuche): Notiz sicher entfernen.
      await env.DB.prepare("DELETE FROM notes WHERE id = ? AND fehlversuche >= ?").bind(id, KONFIG.notizMaxFehlversuche).run();
      return nichtDa();
    }
    if (f.fehlversuche >= KONFIG.notizMaxFehlversuche) {
      await env.DB.prepare("DELETE FROM notes WHERE id = ? AND fehlversuche >= ?").bind(id, KONFIG.notizMaxFehlversuche).run();
    }
    return json({ fehler: "passwort", verbleibend: Math.max(0, KONFIG.notizMaxFehlversuche - f.fehlversuche) }, 403);
  }

  // Vorzeitig löschen mit Lösch-Token.
  if (req.method !== "DELETE") return fehler(405, "methode");
  const h = /^Bearer ([0-9a-f]{64})$/i.exec(req.headers.get("authorization") ?? "");
  const hash = await sha256Hex(h ? h[1].toLowerCase() : "kein-token");
  if (!h || !ID.test(id)) return fehler(401, "kein_zugang");
  const r = await env.DB.prepare("DELETE FROM notes WHERE id = ? AND delete_token_hash = ?").bind(id, hash).run();
  return r.meta.changes === 1 ? new Response(null, { status: 204, headers: { "cache-control": "no-store" } }) : fehler(401, "kein_zugang");
}

export function raeumeNotizenAuf(env: Env, jetzt: number) {
  return [
    env.DB.prepare("DELETE FROM notes WHERE expires_at <= ?").bind(jetzt),
    // Notizen ohne Zugriffswert (Altbestand, Format 1) sind seit dem Stichtag nicht mehr abrufbar: entfernen statt liegen lassen.
    env.DB.prepare("DELETE FROM notes WHERE access_hash IS NULL"),
    env.DB.prepare("DELETE FROM note_erzeugungen WHERE zeit <= ?").bind(jetzt - 60 * MIN),
  ];
}
