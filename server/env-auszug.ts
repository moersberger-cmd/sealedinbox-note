// Auszug aus dem Typ Env des Dienstes: nur die Felder, die server/notes.ts braucht.
export interface Env {
  /** Cloudflare-D1-Datenbank mit den Tabellen aus server/migrations. */
  DB: D1Database;
  /** Geheimer Zufallswert (Salt) für den IP-Hash des Limits. Der Wert ist nicht veröffentlicht. */
  IP_SALT: string;
}
