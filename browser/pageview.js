/* Seitenaufruf-Zähler fürs Adminpanel (cookielos, ohne Einwilligungsabfrage), site="sealedinbox".
   Datenschutzprodukt: Gesendet werden nur der Seitenpfad (nie Query oder Hash), der Referrer und
   Kampagnenparameter. Postfachadresse, Zugriffsschlüssel und Alias liegen nie in der URL und werden
   nie übermittelt. Der Pfad wird zusätzlich auf bekannte Zeichen beschränkt, sonst gilt "/".
   Nur auf sealedinbox.eu, fail-silent. */
(function () {
  "use strict";
  try {
    if (location.hostname !== "sealedinbox.eu") return;
    if (/^\/n(\/|$)/.test(location.pathname)) return; /* Einmal-Notiz: ID im Pfad, nie melden */
    var pfad = /^\/[a-z0-9\-\/]*$/.test(location.pathname) && location.pathname.length <= 80 ? location.pathname : "/";
    var istPruefwerkzeug = false;
    try {
      istPruefwerkzeug = (navigator.userAgent || "").indexOf("Google-InspectionTool") > -1 || navigator.webdriver === true;
    } catch (e) {}
    var p = new URLSearchParams(location.search);
    var kampagne = (p.get("ref") || p.get("utm_campaign") || "").slice(0, 40);
    fetch("https://adminpanel.moersbergerit.de/api/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site: "sealedinbox",
        admin: istPruefwerkzeug ? 1 : 0,
        path: pfad,
        ref: document.referrer || "",
        utm_source: (p.get("utm_source") || "").slice(0, 60),
        utm_campaign: (p.get("utm_campaign") || "").slice(0, 60),
        campaign: kampagne
      }),
      keepalive: true,
      mode: "cors"
    }).catch(function () {});
    if (!istPruefwerkzeug) {
      fetch("https://adminpanel.moersbergerit.de/u/e", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "event",
          payload: {
            website: "d50492f1-f3d4-4e26-8be3-4199468fab70",
            hostname: "sealedinbox.eu",
            url: pfad,
            referrer: document.referrer || ""
          }
        }),
        keepalive: true,
        mode: "cors"
      }).catch(function () {});
    }
  } catch (e) {}
})();

// Tageszahlen für eigene Aktionen auf der Startseite und beim Erstellen einer Notiz.
// Auf der Leseseite wird dieses Skript nicht eingebunden.
(function () {
  'use strict';
  if (location.hostname !== 'sealedinbox.eu' || /^\/n(\/|$)/.test(location.pathname)) return;
  // Nur feste Schritte zählen. Die Bedienung wartet nie auf die Messung.
  function einstiegsziel(ziel, hosts) {
    let offen = null, schritt = false;
    function senden(phase) {
      try {
        if (!hosts.includes(location.hostname) || navigator.webdriver || navigator.doNotTrack === '1' ||
            navigator.globalPrivacyControl || /agentqa\/|mit-agent-prerender/i.test(navigator.userAgent) ||
            /(?:^|;\s*)mit_internal=1(?:;|$)/.test(document.cookie)) return Promise.resolve(false);
        return fetch('https://adminpanel.moersbergerit.de/api/pageview', {
          method: 'POST', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer',
          body: 'einstieg1:' + ziel + ':' + phase
        }).then(r => r.status === 202, () => false);
      } catch { return Promise.resolve(false); }
    }
    function melden(phase) {
      if (phase === 'start') {
        if (!offen) { offen = senden(phase); schritt = false; }
        return;
      }
      if (!offen || (phase === 'schritt' && schritt)) return;
      if (phase === 'schritt') schritt = true;
      offen.then(ok => { if (ok) senden(phase); });
      if (phase === 'fertig' || phase === 'verlassen') offen = null;
    }
    window.addEventListener('pagehide', e => { if (!e.persisted) melden('verlassen'); });
    return melden;
  }

  const form = document.getElementById('note-form');
  const ergebnis = document.getElementById('note-result');
  const senden = document.getElementById('note-submit');
  if (form && ergebnis && senden) {
    const melden = einstiegsziel('notiz', ['sealedinbox.eu']);
    // Nur Zustände der Bedienelemente, keine Texte, Inhalte oder Freigabelinks.
    document.getElementById('note-text')?.addEventListener('input', () => melden('start'));
    form.addEventListener('submit', () => {
      if (!senden.disabled) melden('start');
    }, true);
    new MutationObserver(() => {
      if (!ergebnis.hidden) melden('fertig');
      else if (senden.disabled) melden('schritt');
      else melden('fehler');
    }).observe(senden, { attributes: true, attributeFilter: ['disabled'] });
  }
  if (document.getElementById('copy-address')) {
    window.postfachSchrittMelden = einstiegsziel('postfach', ['sealedinbox.eu']);
  }
})();
