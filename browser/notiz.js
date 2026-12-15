/* Einmal-Notiz: Oberfläche für /notiz/ (erzeugen) und /n/<id> (lesen).
   Der Schlüssel steht nur im URL-Fragment und wird nie an den Server gesendet. */
import { verschluessele, entschluessele, pruefwert, zugriffswert, fromB64u, MAX_ZEICHEN } from "/notiz-crypto.js?v=2";

const T = {
  de: {
    loading: "Link wird geprüft.", count: "{n} / 10.000 Zeichen", empty: "Bitte geben Sie eine Nachricht ein.",
    busy: "Wird verschlüsselt und gespeichert.", too_many: "Zu viele Notizen in der letzten Stunde. Bitte später erneut versuchen.",
    fail: "Das hat nicht geklappt. Bitte erneut versuchen.", too_big: "Die Nachricht ist zu lang.",
    copied: "Link kopiert.", copy_failed: "Kopieren nicht möglich. Markieren Sie den Link von Hand.",
    text_copied: "Text kopiert.", expiry: "Wird spätestens {t} automatisch gelöscht.",
    deleted: "Notiz gelöscht. Der Link funktioniert nicht mehr.", delete_failed: "Löschen nicht möglich. Die Notiz ist eventuell schon weg.",
    read_title: "Einmal-Notiz", ask_text: "Jemand hat Ihnen eine Notiz geschickt. Sie lässt sich nur einmal öffnen und wird beim Anzeigen gelöscht.",
    pw_label: "Passwort", pw_hint: "Nach 5 falschen Versuchen wird die Notiz gelöscht.", open: "Notiz anzeigen", opening: "Notiz wird geöffnet.",
    deleted_now: "Diese Notiz wurde jetzt gelöscht. Wenn Sie die Seite verlassen oder neu laden, ist sie nicht mehr abrufbar.",
    copy: "Text kopieren", write_own: "Eigene Notiz schreiben", abuse: "Missbrauch melden",
    gone_t: "Bereits gelesen oder abgelaufen", gone_b: "Diese Notiz gibt es nicht mehr. Sie wurde schon gelesen oder ist abgelaufen. Fragen Sie den Absender, falls Sie sie noch brauchen.",
    nokey_t: "Link unvollständig (Schlüssel fehlt)", nokey_b: "Dem Link fehlt der Schlüssel hinter dem #. Bitten Sie den Absender, den vollständigen Link noch einmal zu schicken. Die Notiz wurde nicht angetastet.",
    nodec_t: "Entschlüsselung nicht möglich", nodec_b: "Die Notiz konnte nicht entschlüsselt werden, etwa wegen eines beschädigten Links. Sie ist trotzdem gelöscht. Bitten Sie den Absender um eine neue Notiz.",
    err_t: "Gerade nicht erreichbar", err_b: "Der Dienst antwortet nicht. Die Notiz ist unberührt, bitte laden Sie die Seite gleich noch einmal.",
    erro_t: "Keine Antwort beim Öffnen", erro_b: "Der Dienst antwortet nicht. Falls die Notiz schon abgerufen wurde, ist sie gelöscht; sonst laden Sie die Seite gleich noch einmal.",
    pw_needed: "Bitte geben Sie das Passwort ein.",
    impressum: "Impressum", privacy: "Datenschutz", nav_label: "Hauptnavigation",
    pw_wrong: "Passwort falsch, noch {n} Versuche.", pw_wrong_1: "Passwort falsch, noch 1 Versuch.", plus: "und",
    ttl: { "1h": "in 1 Stunde", "24h": "in 24 Stunden", "7d": "in 7 Tagen" },
  },
  en: {
    loading: "Checking the link.", count: "{n} / 10,000 characters", empty: "Please enter a message.",
    busy: "Encrypting and saving.", too_many: "Too many notes in the last hour. Please try again later.",
    fail: "That did not work. Please try again.", too_big: "The message is too long.",
    copied: "Link copied.", copy_failed: "Copying is not possible. Select the link by hand.",
    text_copied: "Text copied.", expiry: "Deleted automatically {t} at the latest.",
    deleted: "Note deleted. The link no longer works.", delete_failed: "Could not delete. The note may already be gone.",
    read_title: "One-time note", ask_text: "Someone sent you a note. It can be opened only once and is deleted when shown.",
    pw_label: "Password", pw_hint: "After 5 wrong attempts the note is deleted.", open: "Show note", opening: "Opening the note.",
    deleted_now: "This note has now been deleted. If you leave or reload the page it can no longer be retrieved.",
    copy: "Copy text", write_own: "Write your own note", abuse: "Report abuse",
    gone_t: "Already read or expired", gone_b: "This note no longer exists. It was already read or has expired. Ask the sender if you still need it.",
    nokey_t: "Link incomplete (key missing)", nokey_b: "The link is missing the key after the #. Ask the sender to send the complete link again. The note has not been touched.",
    nodec_t: "Could not decrypt", nodec_b: "The note could not be decrypted, for example because of a damaged link. It has been deleted all the same. Ask the sender for a new note.",
    err_t: "Currently unavailable", err_b: "The service is not responding. The note is untouched, please reload the page in a moment.",
    erro_t: "No response while opening", erro_b: "The service is not responding. If the note was already fetched, it has been deleted; otherwise reload the page in a moment.",
    pw_needed: "Please enter the password.",
    impressum: "Legal notice", privacy: "Privacy", nav_label: "Main navigation",
    pw_wrong: "Wrong password, {n} attempts left.", pw_wrong_1: "Wrong password, 1 attempt left.", plus: "and",
    ttl: { "1h": "in 1 hour", "24h": "in 24 hours", "7d": "in 7 days" },
  },
  fr: {
    loading: "Vérification du lien.",
    count: "{n} / 10 000 caractères",
    empty: "Veuillez saisir un message.",
    busy: "Chiffrement et enregistrement en cours.",
    too_many: "Trop de notes au cours de la dernière heure. Veuillez réessayer plus tard.",
    fail: "Cela n’a pas fonctionné. Veuillez réessayer.",
    too_big: "Le message est trop long.",
    copied: "Lien copié.",
    copy_failed: "Copie impossible. Sélectionnez le lien manuellement.",
    text_copied: "Texte copié.",
    expiry: "Suppression automatique {t} au plus tard.",
    deleted: "Note supprimée. Le lien ne fonctionne plus.",
    delete_failed: "Suppression impossible. La note a peut-être déjà disparu.",
    read_title: "Note éphémère",
    ask_text: "Quelqu’un vous a envoyé une note. Elle ne peut être ouverte qu’une seule fois et est supprimée dès qu’elle s’affiche.",
    pw_label: "Mot de passe",
    pw_hint: "Après 5 essais erronés, la note est supprimée.",
    open: "Afficher la note",
    opening: "Ouverture de la note.",
    deleted_now: "Cette note vient d’être supprimée. Si vous quittez la page ou la rechargez, elle ne pourra plus être récupérée.",
    copy: "Copier le texte",
    write_own: "Écrire ma propre note",
    abuse: "Signaler un abus",
    gone_t: "Déjà lue ou expirée",
    gone_b: "Cette note n’existe plus. Elle a déjà été lue ou elle a expiré. Demandez à l’expéditeur si vous en avez encore besoin.",
    nokey_t: "Lien incomplet (clé manquante)",
    nokey_b: "Il manque la clé après le # dans le lien. Demandez à l’expéditeur de renvoyer le lien complet. La note n’a pas été touchée.",
    nodec_t: "Déchiffrement impossible",
    nodec_b: "La note n’a pas pu être déchiffrée, par exemple à cause d’un lien endommagé. Elle a tout de même été supprimée. Demandez une nouvelle note à l’expéditeur.",
    err_t: "Momentanément indisponible",
    err_b: "Le service ne répond pas. La note est intacte, rechargez la page dans un instant.",
    erro_t: "Pas de réponse à l’ouverture", erro_b: "Le service ne répond pas. Si la note a déjà été récupérée, elle est supprimée ; sinon, rechargez la page dans un instant.",
    pw_needed: "Veuillez saisir le mot de passe.",
    impressum: "Mentions légales",
    privacy: "Confidentialité",
    nav_label: "Navigation principale",
    pw_wrong: "Mot de passe incorrect, encore {n} essais.",
    pw_wrong_1: "Mot de passe incorrect, encore 1 essai.",
    ttl: {"1h": "dans 1 heure", "24h": "dans 24 heures", "7d": "dans 7 jours"},
  },
  es: {
    loading: "Comprobando el enlace.",
    count: "{n} / 10.000 caracteres",
    empty: "Escribe un mensaje.",
    busy: "Cifrando y guardando.",
    too_many: "Demasiadas notas en la última hora. Inténtalo de nuevo más tarde.",
    fail: "No ha funcionado. Inténtalo de nuevo.",
    too_big: "El mensaje es demasiado largo.",
    copied: "Enlace copiado.",
    copy_failed: "No se puede copiar. Selecciona el enlace a mano.",
    text_copied: "Texto copiado.",
    expiry: "Se borrará automáticamente {t} como muy tarde.",
    deleted: "Nota borrada. El enlace ya no funciona.",
    delete_failed: "No se pudo borrar. Puede que la nota ya no exista.",
    read_title: "Nota de un solo uso",
    ask_text: "Alguien te ha enviado una nota. Solo se puede abrir una vez y se borra al mostrarla.",
    pw_label: "Contraseña",
    pw_hint: "Tras 5 intentos fallidos, la nota se borra.",
    open: "Mostrar nota",
    opening: "Abriendo la nota.",
    deleted_now: "Esta nota se acaba de borrar. Si sales de la página o la recargas, ya no se podrá recuperar.",
    copy: "Copiar texto",
    write_own: "Escribir mi propia nota",
    abuse: "Denunciar abuso",
    gone_t: "Ya leída o caducada",
    gone_b: "Esta nota ya no existe. Ya se leyó o ha caducado. Pregunta al remitente si todavía la necesitas.",
    nokey_t: "Enlace incompleto (falta la clave)",
    nokey_b: "Al enlace le falta la clave detrás del #. Pide al remitente que te envíe de nuevo el enlace completo. La nota no se ha tocado.",
    nodec_t: "No se pudo descifrar",
    nodec_b: "No se pudo descifrar la nota, por ejemplo porque el enlace está dañado. Aun así, se ha borrado. Pide al remitente una nota nueva.",
    err_t: "No disponible en este momento",
    err_b: "El servicio no responde. La nota está intacta; recarga la página en un momento.",
    erro_t: "Sin respuesta al abrir", erro_b: "El servicio no responde. Si la nota ya se recuperó, está eliminada; si no, recarga la página en un momento.",
    pw_needed: "Introduce la contraseña.",
    impressum: "Aviso legal",
    privacy: "Privacidad",
    nav_label: "Navegación principal",
    pw_wrong: "Contraseña incorrecta, te quedan {n} intentos.",
    pw_wrong_1: "Contraseña incorrecta, te queda 1 intento.",
    ttl: {"1h": "en 1 hora", "24h": "en 24 horas", "7d": "en 7 días"},
  },
  it: {
    loading: "Verifica del link in corso.",
    count: "{n} / 10.000 caratteri",
    empty: "Inserisci un messaggio.",
    busy: "Cifratura e salvataggio in corso.",
    too_many: "Troppe note nell’ultima ora. Riprova più tardi.",
    fail: "Non ha funzionato. Riprova.",
    too_big: "Il messaggio è troppo lungo.",
    copied: "Link copiato.",
    copy_failed: "Impossibile copiare. Seleziona il link a mano.",
    text_copied: "Testo copiato.",
    expiry: "Verrà eliminata automaticamente al più tardi {t}.",
    deleted: "Nota eliminata. Il link non funziona più.",
    delete_failed: "Impossibile eliminare. La nota potrebbe essere già sparita.",
    read_title: "Nota monouso",
    ask_text: "Qualcuno ti ha inviato una nota. Si può aprire una sola volta e viene eliminata quando la visualizzi.",
    pw_label: "Password",
    pw_hint: "Dopo 5 tentativi errati la nota viene eliminata.",
    open: "Mostra nota",
    opening: "Apertura della nota.",
    deleted_now: "Questa nota è stata appena eliminata. Se lasci la pagina o la ricarichi, non sarà più recuperabile.",
    copy: "Copia testo",
    write_own: "Scrivi la tua nota",
    abuse: "Segnala un abuso",
    gone_t: "Già letta o scaduta",
    gone_b: "Questa nota non esiste più. È già stata letta oppure è scaduta. Chiedi al mittente se ti serve ancora.",
    nokey_t: "Link incompleto (chiave mancante)",
    nokey_b: "Al link manca la chiave dopo il #. Chiedi al mittente di inviare di nuovo il link completo. La nota non è stata toccata.",
    nodec_t: "Decifratura non riuscita",
    nodec_b: "Non è stato possibile decifrare la nota, ad esempio perché il link è danneggiato. È stata comunque eliminata. Chiedi al mittente una nuova nota.",
    err_t: "Al momento non raggiungibile",
    err_b: "Il servizio non risponde. La nota è intatta: ricarica la pagina tra un attimo.",
    erro_t: "Nessuna risposta all’apertura", erro_b: "Il servizio non risponde. Se la nota è già stata recuperata, è stata eliminata; altrimenti ricarica la pagina tra un attimo.",
    pw_needed: "Inserisci la password.",
    impressum: "Note legali",
    privacy: "Privacy",
    nav_label: "Navigazione principale",
    pw_wrong: "Password errata, ancora {n} tentativi.",
    pw_wrong_1: "Password errata, ancora 1 tentativo.",
    ttl: {"1h": "tra 1 ora", "24h": "tra 24 ore", "7d": "tra 7 giorni"},
  },
  nl: {
    loading: "Link wordt gecontroleerd.",
    count: "{n} / 10.000 tekens",
    empty: "Voer een bericht in.",
    busy: "Bezig met versleutelen en opslaan.",
    too_many: "Te veel notities in het afgelopen uur. Probeer het later opnieuw.",
    fail: "Dat is niet gelukt. Probeer het opnieuw.",
    too_big: "Het bericht is te lang.",
    copied: "Link gekopieerd.",
    copy_failed: "Kopiëren lukt niet. Selecteer de link zelf.",
    text_copied: "Tekst gekopieerd.",
    expiry: "Uiterlijk {t} automatisch gewist.",
    deleted: "Notitie gewist. De link werkt niet meer.",
    delete_failed: "Wissen is niet gelukt. De notitie is misschien al weg.",
    read_title: "Eenmalige notitie",
    ask_text: "Iemand heeft je een notitie gestuurd. Ze kan maar één keer worden geopend en wordt gewist zodra ze wordt getoond.",
    pw_label: "Wachtwoord",
    pw_hint: "Na 5 foute pogingen wordt de notitie gewist.",
    open: "Notitie tonen",
    opening: "Notitie wordt geopend.",
    deleted_now: "Deze notitie is nu gewist. Als je de pagina verlaat of herlaadt, is ze niet meer op te halen.",
    copy: "Tekst kopiëren",
    write_own: "Eigen notitie schrijven",
    abuse: "Misbruik melden",
    gone_t: "Al gelezen of verlopen",
    gone_b: "Deze notitie bestaat niet meer. Ze is al gelezen of verlopen. Vraag het de afzender als je haar nog nodig hebt.",
    nokey_t: "Link onvolledig (sleutel ontbreekt)",
    nokey_b: "In de link ontbreekt de sleutel achter de #. Vraag de afzender om de volledige link opnieuw te sturen. De notitie is niet aangeraakt.",
    nodec_t: "Ontsleutelen mislukt",
    nodec_b: "De notitie kon niet worden ontsleuteld, bijvoorbeeld door een beschadigde link. Ze is toch gewist. Vraag de afzender om een nieuwe notitie.",
    err_t: "Tijdelijk niet bereikbaar",
    err_b: "De dienst reageert niet. De notitie is onaangeroerd; laad de pagina zo meteen opnieuw.",
    erro_t: "Geen antwoord bij het openen", erro_b: "De dienst reageert niet. Als de notitie al is opgehaald, is ze verwijderd; laad anders de pagina zo meteen opnieuw.",
    pw_needed: "Voer het wachtwoord in.",
    impressum: "Colofon",
    privacy: "Privacy",
    nav_label: "Hoofdnavigatie",
    pw_wrong: "Wachtwoord onjuist, nog {n} pogingen.",
    pw_wrong_1: "Wachtwoord onjuist, nog 1 poging.",
    ttl: {"1h": "over 1 uur", "24h": "over 24 uur", "7d": "over 7 dagen"},
  },
  pl: {
    loading: "Sprawdzanie linku.",
    count: "{n} / 10 000 znaków",
    empty: "Wpisz wiadomość.",
    busy: "Szyfrowanie i zapisywanie.",
    too_many: "Zbyt wiele notatek w ostatniej godzinie. Spróbuj ponownie później.",
    fail: "Nie udało się. Spróbuj ponownie.",
    too_big: "Wiadomość jest za długa.",
    copied: "Link skopiowany.",
    copy_failed: "Nie można skopiować. Zaznacz link ręcznie.",
    text_copied: "Tekst skopiowany.",
    expiry: "Zostanie automatycznie usunięta najpóźniej {t}.",
    deleted: "Notatka usunięta. Link już nie działa.",
    delete_failed: "Nie udało się usunąć. Notatki może już nie być.",
    read_title: "Jednorazowa notatka",
    ask_text: "Ktoś przesłał Ci notatkę. Można ją otworzyć tylko raz, a po wyświetleniu zostaje usunięta.",
    pw_label: "Hasło",
    pw_hint: "Po 5 błędnych próbach notatka zostanie usunięta.",
    open: "Pokaż notatkę",
    opening: "Otwieranie notatki.",
    deleted_now: "Ta notatka została właśnie usunięta. Po opuszczeniu strony lub jej odświeżeniu nie będzie już można jej pobrać.",
    copy: "Kopiuj tekst",
    write_own: "Napisz własną notatkę",
    abuse: "Zgłoś nadużycie",
    gone_t: "Już odczytana lub wygasła",
    gone_b: "Tej notatki już nie ma. Została odczytana albo wygasła. Jeśli nadal jej potrzebujesz, zapytaj nadawcę.",
    nokey_t: "Link niekompletny (brak klucza)",
    nokey_b: "W linku brakuje klucza za znakiem #. Poproś nadawcę o ponowne wysłanie pełnego linku. Notatka nie została naruszona.",
    nodec_t: "Nie można odszyfrować",
    nodec_b: "Nie udało się odszyfrować notatki, na przykład z powodu uszkodzonego linku. Mimo to została usunięta. Poproś nadawcę o nową notatkę.",
    err_t: "Chwilowo niedostępne",
    err_b: "Usługa nie odpowiada. Notatka jest nietknięta, odśwież stronę za chwilę.",
    erro_t: "Brak odpowiedzi przy otwieraniu", erro_b: "Usługa nie odpowiada. Jeśli notatka została już pobrana, jest usunięta; w przeciwnym razie odśwież stronę za chwilę.",
    pw_needed: "Wpisz hasło.",
    impressum: "Informacje prawne",
    privacy: "Prywatność",
    nav_label: "Menu główne",
    pw_wrong: "Nieprawidłowe hasło, pozostały {n} próby.",
    pw_wrong_1: "Nieprawidłowe hasło, pozostała 1 próba.",
    ttl: {"1h": "za 1 godzinę", "24h": "za 24 godziny", "7d": "za 7 dni"},
  },
};
const seite = document.body.dataset.notePage;
const SPRACHEN = Object.keys(T);
const ZAHLEN = { de: "de-DE", en: "en-US", fr: "fr-FR", es: "es-ES", it: "it-IT", nl: "nl-NL", pl: "pl-PL" };
// Leseseite: lang-Parameter des Ersteller-Links (nur ein Sprachcode, nie der Schlüssel), sonst Browsersprache, sonst Englisch.
// Das Fragment mit dem Schlüssel wird dabei nicht angefasst.
function leseSprache() {
  const param = (new URLSearchParams(location.search).get("lang") || "").toLowerCase();
  if (SPRACHEN.includes(param)) return param;
  for (const l of (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""])) {
    const code = String(l).toLowerCase().slice(0, 2);
    if (SPRACHEN.includes(code)) return code;
  }
  return "en";
}
const lang = seite === "read" ? leseSprache() : SPRACHEN.includes(document.documentElement.lang) ? document.documentElement.lang : "de";
const t = (k, v = {}) => String(T[lang][k]).replace(/\{(\w+)\}/g, (m, f) => (f in v ? v[f] : m));
const $ = (id) => document.getElementById(id);

async function kopiere(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

async function senden(pfad, methode, opts = {}) {
  const res = await fetch(pfad, {
    method: methode, cache: "no-store", referrerPolicy: "no-referrer", credentials: "omit",
    headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.token ? { Authorization: "Bearer " + opts.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  return res;
}

function erzeugen() {
  const form = $("note-form"), text = $("note-text"), status = $("note-status");
  let letzte = null;
  const zaehle = () => { $("note-count").textContent = t("count", { n: [...text.value].length.toLocaleString(ZAHLEN[lang]) }); };
  text.addEventListener("input", zaehle);
  zaehle();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    if (!text.value.trim()) { status.textContent = t("empty"); text.focus(); return; }
    if ([...text.value].length > MAX_ZEICHEN) { status.textContent = t("too_big"); return; }
    $("note-submit").disabled = true;
    status.textContent = t("busy");
    try {
      const ttl = $("note-ttl").value;
      const { schluessel, koerper } = await verschluessele(text.value, $("note-password").value);
      const res = await senden("/api/notes", "POST", { body: { ...koerper, ttl } });
      if (res.status === 429) { status.textContent = t("too_many"); return; }
      if (res.status === 413) { status.textContent = t("too_big"); return; }
      if (!res.ok) { status.textContent = t("fail"); return; }
      const j = await res.json();
      letzte = { id: j.id, token: j.deleteToken };
      // Schlüssel nur im Fragment: wird von Browsern nie an den Server gesendet.
      $("note-link").value = location.origin + "/n/" + j.id + "?lang=" + lang + "#" + schluessel;
      $("note-expiry").textContent = t("expiry", { t: T[lang].ttl[ttl] });
      text.value = ""; $("note-password").value = ""; zaehle();
      form.hidden = true;
      $("note-result").hidden = false;
      status.textContent = "";
      $("note-link").focus(); $("note-link").select();
    } catch { status.textContent = t("fail"); }
    finally { $("note-submit").disabled = false; }
  });
  $("note-link").addEventListener("focus", (e) => e.target.select());
  $("note-copy").addEventListener("click", async () => {
    const ok = await kopiere($("note-link").value);
    status.textContent = ok ? t("copied") : t("copy_failed");
    if (!ok) { $("note-link").focus(); $("note-link").select(); }
  });
  $("note-delete").addEventListener("click", async () => {
    if (!letzte) return;
    try {
      const res = await senden("/api/notes/" + letzte.id, "DELETE", { token: letzte.token });
      status.textContent = res.status === 204 ? t("deleted") : t("delete_failed");
      if (res.status === 204) { $("note-link").value = ""; letzte = null; $("note-copy").disabled = true; $("note-delete").disabled = true; }
    } catch { status.textContent = t("delete_failed"); }
  });
  $("note-again").addEventListener("click", () => {
    $("note-result").hidden = true; $("note-link").value = ""; letzte = null;
    $("note-copy").disabled = false; $("note-delete").disabled = false;
    form.hidden = false; status.textContent = ""; text.focus();
  });
}

function lesen() {
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  document.documentElement.lang = lang;
  document.title = t("read_title") + " | SealedInbox";
  for (const el of document.querySelectorAll("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label));
  for (const el of document.querySelectorAll("[data-href]")) el.setAttribute("href", el.dataset.href === "home" ? (lang === "de" ? "/" : "/" + lang + "/") : "/" + (lang === "de" ? "" : lang + "/") + "notiz/");
  const zeige = (teil) => { for (const id of ["read-loading", "read-ask", "read-content", "read-msg"]) $(id).hidden = id !== teil; };
  const meldung = (k) => { $("read-msg-title").textContent = t(k + "_t"); $("read-msg-body").textContent = t(k + "_b"); zeige("read-msg"); $("read-msg-title").tabIndex = -1; $("read-msg-title").focus(); };
  const id = (/^\/n\/([a-f0-9]{32})\/?$/.exec(location.pathname) || [])[1];
  const schluessel = location.hash.slice(1);
  let mitPasswort = false, salt = null, gueltig = false;
  try { gueltig = fromB64u(schluessel).length === 32; } catch { /* Schlüssel fehlt oder ist beschädigt */ }
  if (!id) return meldung("gone");
  // Ohne Schlüssel wird nichts abgerufen, die Notiz bleibt unberührt.
  if (!gueltig) return meldung("nokey");
  (async () => {
    // Nur lesender Status, verbraucht nichts. Das Abrufen passiert erst nach dem Klick per POST.
    try {
      const res = await senden("/api/notes/" + id + "/status", "POST", { body: { access: await zugriffswert(schluessel) } });
      if (res.status === 404) return meldung("gone");
      if (!res.ok) return meldung("err");
      const j = await res.json();
      mitPasswort = j.hasPassword === true;
      if (mitPasswort) salt = fromB64u(j.salt);
    } catch { return meldung("err"); }
    $("read-pw-row").hidden = !mitPasswort;
    zeige("read-ask");
    $("read-open").focus();
  })();
  $("read-open").addEventListener("click", async () => {
    const pw = $("read-password").value;
    if (!$("read-pw-row").hidden && !pw) { $("read-status").textContent = t("pw_needed"); $("read-password").focus(); return; }
    $("read-open").disabled = true;
    $("read-status").textContent = t("opening");
    let daten, wrong = false;
    try {
      // Bei Passwort-Notizen zuerst der Prüfwert: nur bei passendem Wert wird die Notiz ausgegeben und gelöscht.
      const body = { access: await zugriffswert(schluessel), ...(mitPasswort ? { verifier: await pruefwert(schluessel, pw, salt) } : {}) };
      const res = await senden("/api/notes/" + id + "/open", "POST", { body });
      if (res.status === 404) return meldung("gone");
      if (res.status === 403) {
        const rest = Number((await res.json().catch(() => ({}))).verbleibend);
        $("read-open").disabled = false;
        if (!(rest > 0)) return meldung("gone");
        $("read-status").textContent = t(rest === 1 ? "pw_wrong_1" : "pw_wrong", { n: rest });
        $("read-password").value = ""; $("read-password").focus();
        wrong = true;
        return;
      }
      if (!res.ok) { $("read-open").disabled = false; return meldung("erro"); }
      daten = await res.json();
    } catch { $("read-open").disabled = false; return meldung("erro"); } finally { if (!wrong) $("read-status").textContent = ""; }
    try {
      $("read-text").textContent = await entschluessele(daten, schluessel, pw);
    } catch { return meldung("nodec"); }
    // Die Notiz ist jetzt gelöscht: Schlüssel aus der Adresszeile nehmen (nicht schon beim Laden, damit Neuladen vor dem Klick geht).
    try { history.replaceState(null, "", location.pathname + location.search); } catch { /* ohne Wirkung auf die Anzeige */ }
    zeige("read-content");
    $("read-text").focus();
  });
  $("read-copy").addEventListener("click", async () => {
    $("read-status").textContent = (await kopiere($("read-text").textContent)) ? t("text_copied") : t("copy_failed");
  });
}

if (seite === "create") erzeugen();
else if (seite === "read") lesen();
