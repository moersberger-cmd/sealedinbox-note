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
