// Kleine Hilfen für die Einmal-Notiz, ohne weitere Abhängigkeiten.

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * IP für das Rate Limit normalisieren: IPv4 bleibt ganz, IPv6 wird auf das /64-Präfix gekürzt
 * (ein Anschluss hat meist ein ganzes /64; sonst ließe sich das Limit mit Adresswechseln umgehen).
 * IPv4-gemappte IPv6-Adressen (::ffff:1.2.3.4) zählen als IPv4.
 */
export function normalisiereIp(ip: string): string {
  const s = ip.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (!s.includes(":")) return s;
  const mapped = /^(?:0{0,4}:){2,5}(?:ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s);
  if (mapped) return mapped[1];
  let kopf: string[];
  const dd = s.indexOf("::");
  if (dd >= 0) {
    const links = s.slice(0, dd) ? s.slice(0, dd).split(":") : [];
    const rechts = s.slice(dd + 2) ? s.slice(dd + 2).split(":") : [];
    kopf = [...links, ...Array(Math.max(0, 8 - links.length - rechts.length)).fill("0"), ...rechts];
  } else {
    kopf = s.split(":");
  }
  if (kopf.length !== 8 || kopf.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return s; // unbekanntes Format: unverändert
  return kopf.slice(0, 4).map((g) => g.padStart(4, "0")).join(":") + "::/64";
}
