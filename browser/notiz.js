/* Einmal-Notiz: Oberfläche für /notiz/ (erzeugen) und /n/<id> (lesen).
   Der Schlüssel steht nur im URL-Fragment und wird nie an den Server gesendet. */
import { verschluessele, entschluessele, pruefwerte, zugriffswert, fromB64u, MAX_ZEICHEN } from "/notiz-crypto.js?v=3";

const T = {
  de: {
    overload: "Der Dienst ist gerade ausgelastet und nimmt keine neuen Notizen an. Das liegt nicht an Ihnen. Bitte versuchen Sie es später noch einmal.",
    expiry_date: "Löschzeitpunkt spätestens: {d}.", read_expiry: "Diese Notiz ist lesbar bis {d}.",
    unsaved: "Sie haben den Link noch nicht kopiert. Wenn Sie weitergehen, ist er weg und die Notiz bleibt bis zum Ablauf ungelesen auf dem Server. Trotzdem eine neue Notiz beginnen?",
    loading: "Link wird geprüft.", count: "{n} / 10.000 Zeichen", empty: "Bitte geben Sie eine Nachricht ein.",
    busy: "Wird verschlüsselt und gespeichert.", too_many: "Zu viele Notizen in der letzten Stunde. Bitte später erneut versuchen.",
    fail: "Das hat nicht geklappt. Bitte erneut versuchen.", too_big: "Die Nachricht ist zu lang.",
    copied: "Link kopiert.", copy_failed: "Kopieren nicht möglich. Markieren Sie den Link von Hand.",
    text_copied: "Text kopiert.", expiry: "Wird spätestens {t} automatisch gelöscht.",
    deleted: "Notiz gelöscht. Der Link funktioniert nicht mehr.", delete_failed: "Löschen nicht bestätigt. Die Notiz ist eventuell nicht mehr verfügbar.",
    read_title: "Einmal-Notiz", ask_text: "Jemand hat Ihnen eine Notiz geschickt. Sie lässt sich nur einmal öffnen und wird beim Anzeigen gelöscht.",
    pw_label: "Passwort", pw_hint: "Nach 5 falschen Versuchen wird die Notiz gelöscht.", open: "Notiz anzeigen", opening: "Notiz wird geöffnet.",
    deleted_now: "Diese Notiz wurde jetzt gelöscht. Wenn Sie die Seite verlassen oder neu laden, ist sie nicht mehr abrufbar.",
    copy: "Text kopieren", write_own: "Eigene Notiz schreiben", abuse: "Missbrauch melden",
    gone_t: "Notiz nicht verfügbar", gone_b: "Die Notiz wurde abgerufen, gelöscht oder ist abgelaufen, oder der Link wurde beim Kopieren verändert. Prüfen Sie den Link mit dem Absender oder bitten Sie um eine neue Notiz.",
    nokey_t: "Link ohne Schlüssel", nokey_b: "Dem Link fehlt der Schlüssel hinter dem #, oder er wurde beim Kopieren verändert. Haben Sie die Notiz hier schon gelesen, ist sie gelöscht und lässt sich nicht noch einmal öffnen. Sonst prüfen Sie den Link mit dem Absender.",
    pw_show: "Passwort anzeigen",
    nodec_t: "Entschlüsselung nicht möglich", nodec_b: "Die Notiz konnte nicht entschlüsselt werden, etwa wegen eines beschädigten Links. Sie ist trotzdem gelöscht. Bitten Sie den Absender um eine neue Notiz.",
    err_t: "Gerade nicht erreichbar", err_b: "Der Dienst antwortet nicht. Von dieser Seite wurde nichts abgerufen, bitte laden Sie die Seite gleich noch einmal.",
    erro_t: "Keine Antwort beim Öffnen", erro_b: "Der Dienst antwortet nicht. Falls die Notiz schon abgerufen wurde, ist sie gelöscht; sonst laden Sie die Seite gleich noch einmal.",
    pw_needed: "Bitte geben Sie das Passwort ein.",
    impressum: "Impressum", privacy: "Datenschutz", nav_label: "Hauptnavigation",
    pw_wrong: "Passwort falsch, noch {n} Versuche.", pw_wrong_1: "Passwort falsch, noch 1 Versuch.", plus: "und",
    ttl: { "1h": "in 1 Stunde", "24h": "in 24 Stunden", "7d": "in 7 Tagen" },
    save_receipt: "Löschbeleg speichern (.txt)",
    receipt_hint: "Für später speichern und auf dieser Seite unter „Mit Löschbeleg löschen“ auswählen. Bewahren Sie die Datei getrennt vom Link auf. Jeder mit der Datei kann die Notiz löschen. Sie enthält weder Text noch Leselink.",
    use_receipt: "Mit Löschbeleg löschen",
    receipt_limit: "Nach Schließen des Tabs brauchen Sie den zuvor gespeicherten Löschbeleg. Wir können ihn nicht ersetzen. Bereits abgerufene Inhalte bleiben beim Empfänger. Es gibt keine Lesebestätigung.",
    receipt_file: "Löschbeleg auswählen",
    delete_receipt: "Notiz endgültig löschen",
    bad_receipt: "Kein gültiger Löschbeleg. Bitte die gespeicherte Textdatei auswählen.",
    deleting: "Notiz wird gelöscht …",
  },
  en: {
    overload: "The service is currently at capacity and is not accepting new notes. This is not caused by you. Please try again later.",
    expiry_date: "Latest deletion time: {d}.", read_expiry: "This note can be read until {d}.",
    unsaved: "You have not copied the link yet. If you continue, the link is gone and the note stays unread on the server until it expires. Start a new note anyway?",
    loading: "Checking the link.", count: "{n} / 10,000 characters", empty: "Please enter a message.",
    busy: "Encrypting and saving.", too_many: "Too many notes in the last hour. Please try again later.",
    fail: "That did not work. Please try again.", too_big: "The message is too long.",
    copied: "Link copied.", copy_failed: "Copying is not possible. Select the link by hand.",
    text_copied: "Text copied.", expiry: "Deleted automatically {t} at the latest.",
    deleted: "Note deleted. The link no longer works.", delete_failed: "Deletion not confirmed. The note may no longer be available.",
    read_title: "One-time note", ask_text: "Someone sent you a note. It can be opened only once and is deleted when shown.",
    pw_label: "Password", pw_hint: "After 5 wrong attempts the note is deleted.", open: "Show note", opening: "Opening the note.",
    deleted_now: "This note has now been deleted. If you leave or reload the page it can no longer be retrieved.",
    copy: "Copy text", write_own: "Write your own note", abuse: "Report abuse",
    gone_t: "Note unavailable", gone_b: "The note was retrieved, deleted or has expired, or the link was changed when it was copied. Check the link with the sender or ask for a new note.",
    nokey_t: "Link without key", nokey_b: "The link is missing the key after the #, or it was changed when it was copied. If you have already read the note here, it has been deleted and cannot be opened again. Otherwise check the link with the sender.",
    pw_show: "Show password",
    nodec_t: "Could not decrypt", nodec_b: "The note could not be decrypted, for example because of a damaged link. It has been deleted all the same. Ask the sender for a new note.",
    err_t: "Currently unavailable", err_b: "The service is not responding. Nothing was retrieved from this page, please reload the page in a moment.",
    erro_t: "No response while opening", erro_b: "The service is not responding. If the note was already fetched, it has been deleted; otherwise reload the page in a moment.",
    pw_needed: "Please enter the password.",
    impressum: "Legal notice", privacy: "Privacy", nav_label: "Main navigation",
    pw_wrong: "Wrong password, {n} attempts left.", pw_wrong_1: "Wrong password, 1 attempt left.", plus: "and",
    ttl: { "1h": "in 1 hour", "24h": "in 24 hours", "7d": "in 7 days" },
    save_receipt: "Save deletion file (.txt)",
    receipt_hint: "Save for later and use “Delete with a deletion file” on this page. Keep the file separate from the link. Anyone with the file can delete the note. It contains neither the text nor the reading link.",
    use_receipt: "Delete with a deletion file",
    receipt_limit: "Once you close the tab, you need the deletion file you saved. We cannot replace it. Anything already retrieved stays with the recipient. There is no read receipt.",
    receipt_file: "Choose deletion file",
    delete_receipt: "Permanently delete note",
    bad_receipt: "Invalid deletion file. Choose the saved text file.",
    deleting: "Deleting note…",
  },
  fr: {
    overload: "Le service est actuellement saturé et n’accepte pas de nouvelles notes. Cela ne vient pas de vous. Veuillez réessayer plus tard.",
    expiry_date: "Suppression au plus tard le {d}.", read_expiry: "Cette note est lisible jusqu’au {d}.",
    unsaved: "Vous n’avez pas encore copié le lien. Si vous continuez, le lien est perdu et la note reste non lue sur le serveur jusqu’à son expiration. Commencer quand même une nouvelle note ?",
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
    delete_failed: "Suppression non confirmée. La note est peut-être indisponible.",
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
    gone_t: "Note indisponible",
    gone_b: "La note a été récupérée, supprimée ou a expiré, ou le lien a été modifié lors de la copie. Vérifiez le lien avec l’expéditeur ou demandez une nouvelle note.",
    nokey_t: "Lien sans clé",
    nokey_b: "Il manque au lien la clé après le #, ou il a été modifié lors de la copie. Si vous avez déjà lu la note ici, elle est supprimée et ne peut pas être rouverte. Sinon, vérifiez le lien avec l’expéditeur.",
    pw_show: "Afficher le mot de passe",
    nodec_t: "Déchiffrement impossible",
    nodec_b: "La note n’a pas pu être déchiffrée, par exemple à cause d’un lien endommagé. Elle a tout de même été supprimée. Demandez une nouvelle note à l’expéditeur.",
    err_t: "Momentanément indisponible",
    err_b: "Le service ne répond pas. Rien n’a été récupéré depuis cette page, rechargez la page dans un instant.",
    erro_t: "Pas de réponse à l’ouverture", erro_b: "Le service ne répond pas. Si la note a déjà été récupérée, elle est supprimée ; sinon, rechargez la page dans un instant.",
    pw_needed: "Veuillez saisir le mot de passe.",
    impressum: "Mentions légales",
    privacy: "Confidentialité",
    nav_label: "Navigation principale",
    pw_wrong: "Mot de passe incorrect, encore {n} essais.",
    pw_wrong_1: "Mot de passe incorrect, encore 1 essai.",
    ttl: {"1h": "dans 1 heure", "24h": "dans 24 heures", "7d": "dans 7 jours"},
    save_receipt: "Enregistrer le fichier de suppression (.txt)",
    receipt_hint: "À enregistrer pour plus tard, puis choisir « Utiliser un fichier de suppression » sur cette page. Gardez le fichier séparé du lien. Toute personne ayant le fichier peut supprimer la note. Il ne contient ni texte ni lien de lecture.",
    use_receipt: "Utiliser un fichier de suppression",
    receipt_limit: "Une fois l’onglet fermé, il faut le fichier enregistré. Nous ne pouvons pas le remplacer. Le destinataire conserve tout contenu déjà récupéré. Aucun accusé de lecture.",
    receipt_file: "Choisir le fichier de suppression",
    delete_receipt: "Supprimer définitivement la note",
    bad_receipt: "Fichier invalide. Choisissez le fichier texte enregistré.",
    deleting: "Suppression en cours…",
  },
  es: {
    overload: "El servicio está saturado en este momento y no acepta notas nuevas. No es culpa tuya. Inténtalo de nuevo más tarde.",
    expiry_date: "Se elimina como máximo el {d}.", read_expiry: "Esta nota se puede leer hasta el {d}.",
    unsaved: "Todavía no has copiado el enlace. Si continúas, el enlace se pierde y la nota queda sin leer en el servidor hasta que caduque. ¿Empezar una nota nueva de todos modos?",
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
    delete_failed: "Borrado sin confirmar. Es posible que la nota ya no esté disponible.",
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
    gone_t: "Nota no disponible",
    gone_b: "La nota se abrió, se borró o caducó, o el enlace se modificó al copiarlo. Comprueba el enlace con el remitente o pide otra nota.",
    nokey_t: "Enlace sin clave",
    nokey_b: "Al enlace le falta la clave después del #, o se modificó al copiarlo. Si ya leíste la nota aquí, se ha borrado y no se puede abrir de nuevo. Si no, comprueba el enlace con el remitente.",
    pw_show: "Mostrar contraseña",
    nodec_t: "No se pudo descifrar",
    nodec_b: "No se pudo descifrar la nota, por ejemplo porque el enlace está dañado. Aun así, se ha borrado. Pide al remitente una nota nueva.",
    err_t: "No disponible en este momento",
    err_b: "El servicio no responde. Desde esta página no se ha recuperado nada; vuelve a cargarla en un momento.",
    erro_t: "Sin respuesta al abrir", erro_b: "El servicio no responde. Si la nota ya se recuperó, está eliminada; si no, recarga la página en un momento.",
    pw_needed: "Introduce la contraseña.",
    impressum: "Aviso legal",
    privacy: "Privacidad",
    nav_label: "Navegación principal",
    pw_wrong: "Contraseña incorrecta, te quedan {n} intentos.",
    pw_wrong_1: "Contraseña incorrecta, te queda 1 intento.",
    ttl: {"1h": "en 1 hora", "24h": "en 24 horas", "7d": "en 7 días"},
    save_receipt: "Guardar archivo de borrado (.txt)",
    receipt_hint: "Guárdalo para más tarde y selecciona «Usar archivo de borrado» en esta página. Guarda el archivo separado del enlace. Cualquiera que lo tenga puede borrar la nota. No incluye el texto ni el enlace de lectura.",
    use_receipt: "Usar archivo de borrado",
    receipt_limit: "Al cerrar la pestaña necesitas el archivo guardado. No podemos reemplazarlo. El destinatario conserva el contenido ya recibido. No hay confirmación de lectura.",
    receipt_file: "Seleccionar archivo de borrado",
    delete_receipt: "Borrar nota definitivamente",
    bad_receipt: "Archivo no válido. Selecciona el archivo de texto guardado.",
    deleting: "Borrando nota…",
  },
  it: {
    overload: "Il servizio è al momento sovraccarico e non accetta nuove note. Non dipende da te. Riprova più tardi.",
    expiry_date: "Eliminazione entro il {d}.", read_expiry: "Questa nota è leggibile fino al {d}.",
    unsaved: "Non hai ancora copiato il link. Se continui, il link va perso e la nota resta non letta sul server fino alla scadenza. Iniziare comunque una nuova nota?",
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
    delete_failed: "Eliminazione non confermata. La nota potrebbe non essere più disponibile.",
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
    gone_t: "Nota non disponibile",
    gone_b: "La nota è stata aperta, eliminata o è scaduta, oppure il link è stato modificato durante la copia. Controlla il link con il mittente o chiedi una nuova nota.",
    nokey_t: "Link senza chiave",
    nokey_b: "Al link manca la chiave dopo il #, oppure è stato modificato durante la copia. Se hai già letto la nota qui, è stata eliminata e non può essere aperta di nuovo. Altrimenti verifica il link con il mittente.",
    pw_show: "Mostra password",
    nodec_t: "Decifratura non riuscita",
    nodec_b: "Non è stato possibile decifrare la nota, ad esempio perché il link è danneggiato. È stata comunque eliminata. Chiedi al mittente una nuova nota.",
    err_t: "Al momento non raggiungibile",
    err_b: "Il servizio non risponde. Da questa pagina non è stato recuperato nulla, ricarica la pagina tra poco.",
    erro_t: "Nessuna risposta all’apertura", erro_b: "Il servizio non risponde. Se la nota è già stata recuperata, è stata eliminata; altrimenti ricarica la pagina tra un attimo.",
    pw_needed: "Inserisci la password.",
    impressum: "Note legali",
    privacy: "Privacy",
    nav_label: "Navigazione principale",
    pw_wrong: "Password errata, ancora {n} tentativi.",
    pw_wrong_1: "Password errata, ancora 1 tentativo.",
    ttl: {"1h": "tra 1 ora", "24h": "tra 24 ore", "7d": "tra 7 giorni"},
    save_receipt: "Salva file di eliminazione (.txt)",
    receipt_hint: "Salvalo per dopo e seleziona «Usa file di eliminazione» su questa pagina. Conserva il file separato dal link. Chiunque abbia il file può eliminare la nota. Non contiene il testo né il link di lettura.",
    use_receipt: "Usa file di eliminazione",
    receipt_limit: "Dopo aver chiuso la scheda serve il file salvato. Non possiamo sostituirlo. Il destinatario conserva i contenuti già ricevuti. Nessuna conferma di lettura.",
    receipt_file: "Seleziona file di eliminazione",
    delete_receipt: "Elimina definitivamente la nota",
    bad_receipt: "File non valido. Seleziona il file di testo salvato.",
    deleting: "Eliminazione in corso…",
  },
  nl: {
    overload: "De dienst is op dit moment overbelast en neemt geen nieuwe notities aan. Dat ligt niet aan jou. Probeer het later opnieuw.",
    expiry_date: "Uiterlijk verwijderd op {d}.", read_expiry: "Deze notitie is leesbaar tot {d}.",
    unsaved: "Je hebt de link nog niet gekopieerd. Als je doorgaat, is de link weg en blijft de notitie ongelezen op de server staan tot ze verloopt. Toch een nieuwe notitie beginnen?",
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
    delete_failed: "Wissen niet bevestigd. De notitie is mogelijk niet meer beschikbaar.",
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
    gone_t: "Notitie niet beschikbaar",
    gone_b: "De notitie is opgehaald, gewist of verlopen, of de link is bij het kopiëren gewijzigd. Controleer de link met de afzender of vraag om een nieuwe notitie.",
    nokey_t: "Link zonder sleutel",
    nokey_b: "In de link ontbreekt de sleutel na de #, of hij is bij het kopiëren veranderd. Heb je de notitie hier al gelezen, dan is hij gewist en kan hij niet opnieuw worden geopend. Controleer anders de link met de afzender.",
    pw_show: "Wachtwoord tonen",
    nodec_t: "Ontsleutelen mislukt",
    nodec_b: "De notitie kon niet worden ontsleuteld, bijvoorbeeld door een beschadigde link. Ze is toch gewist. Vraag de afzender om een nieuwe notitie.",
    err_t: "Tijdelijk niet bereikbaar",
    err_b: "De dienst reageert niet. Via deze pagina is niets opgehaald, laad de pagina zo opnieuw.",
    erro_t: "Geen antwoord bij het openen", erro_b: "De dienst reageert niet. Als de notitie al is opgehaald, is ze verwijderd; laad anders de pagina zo meteen opnieuw.",
    pw_needed: "Voer het wachtwoord in.",
    impressum: "Colofon",
    privacy: "Privacy",
    nav_label: "Hoofdnavigatie",
    pw_wrong: "Wachtwoord onjuist, nog {n} pogingen.",
    pw_wrong_1: "Wachtwoord onjuist, nog 1 poging.",
    ttl: {"1h": "over 1 uur", "24h": "over 24 uur", "7d": "over 7 dagen"},
    save_receipt: "Verwijderbestand opslaan (.txt)",
    receipt_hint: "Bewaar voor later en kies op deze pagina ‘Wissen met verwijderbestand’. Bewaar het bestand apart van de link. Iedereen met het bestand kan de notitie wissen. Het bevat geen tekst of leeslink.",
    use_receipt: "Wissen met verwijderbestand",
    receipt_limit: "Na het sluiten van het tabblad heb je het opgeslagen bestand nodig. We kunnen het niet vervangen. De ontvanger behoudt al opgehaalde inhoud. Er is geen leesbevestiging.",
    receipt_file: "Kies verwijderbestand",
    delete_receipt: "Notitie definitief wissen",
    bad_receipt: "Ongeldig bestand. Kies het opgeslagen tekstbestand.",
    deleting: "Notitie wissen…",
  },
  pl: {
    overload: "Usługa jest obecnie przeciążona i nie przyjmuje nowych notatek. To nie wina użytkownika. Spróbuj ponownie później.",
    expiry_date: "Usunięcie najpóźniej: {d}.", read_expiry: "Tę notatkę można przeczytać do {d}.",
    unsaved: "Nie skopiowano jeszcze linku. Jeśli przejdziesz dalej, link zniknie, a notatka pozostanie nieprzeczytana na serwerze do wygaśnięcia. Zacząć mimo to nową notatkę?",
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
    delete_failed: "Nie potwierdzono usunięcia. Notatka może być już niedostępna.",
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
    gone_t: "Notatka niedostępna",
    gone_b: "Notatka została pobrana, usunięta lub wygasła albo link został zmieniony podczas kopiowania. Sprawdź link z nadawcą lub poproś o nową notatkę.",
    nokey_t: "Link bez klucza",
    nokey_b: "W linku brakuje klucza po znaku # albo link został zmieniony podczas kopiowania. Jeśli notatka została tu już przeczytana, jest usunięta i nie można jej otworzyć ponownie. W przeciwnym razie sprawdź link z nadawcą.",
    pw_show: "Pokaż hasło",
    nodec_t: "Nie można odszyfrować",
    nodec_b: "Nie udało się odszyfrować notatki, na przykład z powodu uszkodzonego linku. Mimo to została usunięta. Poproś nadawcę o nową notatkę.",
    err_t: "Chwilowo niedostępne",
    err_b: "Usługa nie odpowiada. Z tej strony nic nie zostało pobrane, odśwież stronę za chwilę.",
    erro_t: "Brak odpowiedzi przy otwieraniu", erro_b: "Usługa nie odpowiada. Jeśli notatka została już pobrana, jest usunięta; w przeciwnym razie odśwież stronę za chwilę.",
    pw_needed: "Wpisz hasło.",
    impressum: "Informacje prawne",
    privacy: "Prywatność",
    nav_label: "Menu główne",
    pw_wrong: "Nieprawidłowe hasło, pozostały {n} próby.",
    pw_wrong_1: "Nieprawidłowe hasło, pozostała 1 próba.",
    ttl: {"1h": "za 1 godzinę", "24h": "za 24 godziny", "7d": "za 7 dni"},
    save_receipt: "Zapisz plik do usunięcia (.txt)",
    receipt_hint: "Zapisz na później i wybierz na tej stronie „Usuń za pomocą pliku”. Przechowuj plik osobno od linku. Każdy, kto ma plik, może usunąć notatkę. Plik nie zawiera treści ani linku do odczytu.",
    use_receipt: "Usuń za pomocą pliku",
    receipt_limit: "Po zamknięciu karty potrzebny jest wcześniej zapisany plik. Nie możemy go odtworzyć. Odbiorca zachowa już pobraną treść. Nie ma potwierdzenia odczytu.",
    receipt_file: "Wybierz plik do usunięcia",
    delete_receipt: "Usuń notatkę na stałe",
    bad_receipt: "Nieprawidłowy plik. Wybierz zapisany plik tekstowy.",
    deleting: "Usuwanie notatki…",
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
let lang = seite === "read" ? leseSprache() : SPRACHEN.includes(document.documentElement.lang) ? document.documentElement.lang : "de";
const t = (k, v = {}) => String(T[lang][k]).replace(/\{(\w+)\}/g, (m, f) => (f in v ? v[f] : m));
const $ = (id) => document.getElementById(id);

// Datum und Uhrzeit in der Sprache der Seite und der Zeitzone des Geräts.
const datum = (ms) => new Date(ms).toLocaleString(ZAHLEN[lang], { dateStyle: "medium", timeStyle: "short" });

async function kopiere(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

// Schalter „Passwort anzeigen“ unter jedem Passwortfeld, damit sich Tippfehler vor dem Absenden erkennen lassen.
function passwortAnzeigen() {
  for (const feld of document.querySelectorAll('input[type="password"]')) {
    // Sichtbar ist es ein Textfeld: keine Rechtschreibprüfung (manche Browser senden dafür den Text) und kein großer Anfangsbuchstabe.
    feld.spellcheck = false;
    feld.autocapitalize = "none";
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "text-button pw-show";
    knopf.textContent = t("pw_show");
    knopf.setAttribute("aria-pressed", "false");
    knopf.addEventListener("click", () => {
      const an = feld.type === "password";
      feld.type = an ? "text" : "password";
      knopf.setAttribute("aria-pressed", String(an));
    });
    feld.insertAdjacentElement("afterend", knopf);
  }
}

async function senden(pfad, methode, opts = {}) {
  const res = await fetch(pfad, {
    method: methode, cache: "no-store", referrerPolicy: "no-referrer", credentials: "omit",
    headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.token ? { Authorization: "Bearer " + opts.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  return res;
}

async function loeschen(beleg, status) {
  status.textContent = t("deleting");
  try {
    const res = await senden("/api/notes/" + beleg.id, "DELETE", { token: beleg.token });
    status.textContent = res.status === 204 ? t("deleted") : t("delete_failed");
    return res.status === 204;
  } catch {
    status.textContent = t("fail");
    return false;
  }
}

function belegEinlesen() {
  const feld = $("receipt-file"), knopf = $("receipt-delete"), status = $("receipt-status");
  feld.value = "";
  feld.addEventListener("change", () => {
    status.textContent = "";
    knopf.disabled = !feld.files.length;
  });
  knopf.addEventListener("click", async () => {
    const datei = feld.files[0];
    if (!datei) return;
    feld.disabled = knopf.disabled = $("note-submit").disabled = true;
    try {
      // Nur die beiden festen Felder akzeptieren, niemals einen Pfad aus der Datei.
      const treffer = datei.size <= 160 && /^SealedInbox-delete-v1:([a-f0-9]{32}):([a-f0-9]{64})$/.exec((await datei.text()).trim());
      if (!treffer) {
        status.textContent = t("bad_receipt");
        feld.value = "";
        return;
      }
      if (await loeschen({ id: treffer[1], token: treffer[2] }, status)) feld.value = "";
    } catch { status.textContent = t("bad_receipt"); }
    finally { feld.disabled = $("note-submit").disabled = false; knopf.disabled = !feld.files.length; }
  });
}

function erzeugen() {
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  belegEinlesen();
  passwortAnzeigen();
  const form = $("note-form"), text = $("note-text"), status = $("note-status");
  let letzte = null, gesichert = false;
  // Solange ein Link erzeugt, aber weder kopiert noch als Löschbeleg gesichert ist, warnt der Browser vor dem Verlassen.
  window.addEventListener("beforeunload", (e) => { if (letzte && !gesichert) e.preventDefault(); });
  const zaehle = () => {
    const n = [...text.value].length;
    $("note-count").textContent = t("count", { n: n.toLocaleString(ZAHLEN[lang]) });
    $("note-count").classList.toggle("over", n > MAX_ZEICHEN);
    text.setAttribute("aria-invalid", String(n > MAX_ZEICHEN));
  };
  text.setAttribute("aria-describedby", "note-count note-status");
  text.addEventListener("input", () => {
    if (text.getAttribute("aria-invalid") === "true") status.textContent = "";
    zaehle();
  });
  zaehle();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("note-submit").disabled) return;
    status.textContent = "";
    if (!text.value.trim()) { text.setAttribute("aria-invalid", "true"); status.textContent = t("empty"); text.focus(); return; }
    if ([...text.value].length > MAX_ZEICHEN) { status.textContent = t("too_big"); text.focus(); return; }
    $("note-submit").disabled = $("receipt-file").disabled = $("receipt-delete").disabled = true;
    // Nur die tatsächlich abgeschickte Fassung darf nach Erfolg geleert werden.
    text.readOnly = $("note-password").readOnly = $("note-ttl").disabled = true;
    status.textContent = t("busy");
    try {
      const ttl = $("note-ttl").value;
      const { schluessel, koerper } = await verschluessele(text.value, $("note-password").value);
      const res = await senden("/api/notes", "POST", { body: { ...koerper, ttl } });
      if (res.status === 429) { status.textContent = t("too_many"); return; }
      if (res.status === 503) { status.textContent = t("overload"); return; }
      if (res.status === 413) { status.textContent = t("too_big"); return; }
      if (!res.ok) { status.textContent = t("fail"); return; }
      const j = await res.json();
      letzte = { id: j.id, token: j.deleteToken };
      gesichert = false;
      // Schlüssel nur im Fragment: wird von Browsern nie an den Server gesendet.
      $("note-link").value = location.origin + "/n/" + j.id + "?lang=" + lang + "#" + schluessel;
      $("note-expiry").textContent = t("expiry", { t: T[lang].ttl[ttl] }) + (j.laeuftAb ? " " + t("expiry_date", { d: datum(j.laeuftAb) }) : "");
      text.value = ""; $("note-password").value = ""; zaehle();
      $("receipt-file").value = "";
      $("receipt-status").textContent = "";
      $("receipt-use").open = false;
      $("receipt-use").hidden = true;
      form.hidden = true;
      $("note-result").hidden = false;
      status.textContent = "";
      $("note-link").focus(); $("note-link").select();
    } catch { status.textContent = t("fail"); }
    finally {
      text.readOnly = $("note-password").readOnly = $("note-ttl").disabled = false;
      $("note-submit").disabled = $("receipt-file").disabled = false;
      $("receipt-delete").disabled = !$("receipt-file").files.length;
    }
  });
  $("note-link").addEventListener("focus", (e) => e.target.select());
  $("note-link").addEventListener("copy", () => { gesichert = true; });
  $("note-copy").addEventListener("click", async () => {
    const ok = await kopiere($("note-link").value);
    if (ok) gesichert = true;
    status.textContent = ok ? t("copied") : t("copy_failed");
    if (!ok) { $("note-link").focus(); $("note-link").select(); }
  });
  $("save-receipt").addEventListener("click", () => {
    if (!letzte) return;
    const datei = new Blob(["SealedInbox-delete-v1:" + letzte.id + ":" + letzte.token + "\n"], { type: "text/plain" });
    const link = document.createElement("a");
    link.download = "SealedInbox-delete-" + letzte.id.slice(0, 8) + ".txt";
    link.href = URL.createObjectURL(datei);
    link.click();
    gesichert = true;
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  $("note-delete").addEventListener("click", async () => {
    if (!letzte) return;
    $("note-delete").disabled = $("note-again").disabled = $("note-copy").disabled = true;
    if (await loeschen(letzte, status)) {
      $("note-link").value = "";
      $("receipt-save").hidden = true;
      letzte = null;
    }
    $("note-again").disabled = false;
    $("note-delete").disabled = $("note-copy").disabled = !letzte;
  });
  $("note-again").addEventListener("click", () => {
    // Wie beim Verlassen der Seite: Ein noch nicht gesicherter Link geht sonst unbemerkt verloren.
    if (letzte && !gesichert && !window.confirm(t("unsaved"))) return;
    $("note-result").hidden = true; $("note-link").value = ""; letzte = null;
    $("note-copy").disabled = false; $("note-delete").disabled = false;
    $("receipt-use").hidden = $("receipt-save").hidden = false;
    form.hidden = false; status.textContent = ""; text.focus();
  });
}

function lesen() {
  let aktuelleMeldung = null, ablauf = 0;
  const zeige = (teil) => { for (const id of ["read-loading", "read-ask", "read-content", "read-msg"]) $(id).hidden = id !== teil; };
  const meldungText = (k) => { $("read-msg-title").textContent = t(k + "_t"); $("read-msg-body").textContent = t(k + "_b"); };
  const meldung = (k) => { aktuelleMeldung = k; meldungText(k); zeige("read-msg"); $("read-msg-title").tabIndex = -1; $("read-msg-title").focus(); };
  // Texte der Seite in der gewählten Sprache setzen; auch nach dem Umschalten durch die Empfängerin oder den Empfänger.
  const anwenden = () => {
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
    document.documentElement.lang = lang;
    document.title = t("read_title") + " | SealedInbox";
    for (const el of document.querySelectorAll("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label));
    for (const el of document.querySelectorAll("[data-href]")) el.setAttribute("href", el.dataset.href === "home" ? (lang === "de" ? "/" : "/" + lang + "/") : "/" + (lang === "de" ? "" : lang + "/") + "notiz/");
    for (const el of document.querySelectorAll(".pw-show")) el.textContent = t("pw_show");
    $("read-lang").value = lang;
    if (aktuelleMeldung) meldungText(aktuelleMeldung);
    $("read-expiry").hidden = !ablauf;
    if (ablauf) $("read-expiry").textContent = t("read_expiry", { d: datum(ablauf) });
    $("read-status").textContent = "";
  };
  passwortAnzeigen();
  anwenden();
  // Sprachwahl: Die Sprache im Link stammt vom Absender und passt nicht immer zur Empfängerin oder zum Empfänger.
  $("read-lang").addEventListener("change", (e) => {
    if (SPRACHEN.includes(e.target.value)) { lang = e.target.value; anwenden(); }
  });
  const id = (/^\/n\/([a-f0-9]{32})\/?$/.exec(location.pathname) || [])[1];
  const schluessel = location.hash.slice(1);
  let mitPasswort = false, salt = null, gueltig = false;
  try { gueltig = fromB64u(schluessel).length === 32; } catch { /* Schlüssel fehlt oder ist beschädigt */ }
  if (!id) return meldung("gone");
  // Nach dem Lesen fehlt der Schlüssel in der Adresse ebenfalls: Der Text nennt beide Gründe, statt sich etwas zu merken.
  if (!gueltig) return meldung("nokey");
  (async () => {
    // Nur lesender Status, verbraucht nichts. Das Abrufen passiert erst nach dem Klick per POST.
    try {
      const res = await senden("/api/notes/" + id + "/status", "POST", { body: { access: await zugriffswert(schluessel) } });
      if (res.status === 404) return meldung("gone");
      if (!res.ok) return meldung("err");
      const j = await res.json();
      mitPasswort = j.hasPassword === true;
      if (Number.isFinite(j.laeuftAb) && j.laeuftAb > 0) { ablauf = j.laeuftAb; anwenden(); }
      if (mitPasswort) salt = fromB64u(j.salt);
    } catch { return meldung("err"); }
    $("read-pw-row").hidden = !mitPasswort;
    zeige("read-ask");
    $("read-open").focus();
  })();
  $("read-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("read-open").disabled) return;
    const pw = $("read-password").value;
    if (!$("read-pw-row").hidden && !pw) { $("read-status").textContent = t("pw_needed"); $("read-password").focus(); return; }
    $("read-open").disabled = true;
    $("read-status").textContent = t("opening");
    let daten, wrong = false;
    try {
      // Bei Passwort-Notizen zuerst der Prüfwert: nur bei passendem Wert wird die Notiz ausgegeben und gelöscht.
      const body = { access: await zugriffswert(schluessel), ...(mitPasswort ? await pruefwerte(schluessel, pw, salt) : {}) };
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
