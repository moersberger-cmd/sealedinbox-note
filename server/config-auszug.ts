// Auszug aus der Konfiguration des Dienstes: nur die Werte der Einmal-Notiz.
export const KONFIG = {
  /** Einmal-Notiz: Obergrenzen. */
  notizMaxZeichen: 10_000,
  /** 10.000 Zeichen zu je höchstens 4 Byte UTF-8 plus 1 Byte Auffüllmarke, aufgerundet auf 1.024 Byte (40.960), plus 16 Byte GCM-Tag. */
  notizMaxChiffratBytes: 40_976,
  notizMaxFehlversuche: 5,
  notizenJeIpUndStunde: 20,
  notizenGesamtJeMinute: 300,
  notizenMaxGespeichert: 50_000,
  notizTtlMinuten: { "1h": 60, "24h": 1440, "7d": 10_080 },
} as const;

export const MIN = 60_000;
