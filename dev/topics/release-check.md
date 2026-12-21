# Checkliste vor dem Livegang

Lesen: vor einem Merge nach `main` und wenn eine Story einen der Punkte berührt.

## Wann

- Die ganze Liste beim ersten Livegang und wenn Login, Formular, Datenbank, Upload oder KI dazukommt.
- Sonst nur die Punkte, die die Änderung betrifft. Reine Textänderung: keine.
- Der Agent prüft und schreibt das Ergebnis in den PR nach `main`, je Punkt eines von dreien: geprüft mit Beleg, trifft nicht zu mit Grund, offen.
- Bei offenen Punkten entscheidet der Mensch, ob es trotzdem live geht.
- Angriffe nur im eigenen Projekt ausprobieren, lokal oder auf `dev`, mit Testkonten und erfundenen Daten, nicht auf der Live-Seite.

## Security

| Nr | Punkt | So prüfen | Erwartet |
|---|---|---|---|
| 1 | Script im Benutzernamen | `<img src=x onerror=alert(1)>` in jedes Feld eintragen, das später angezeigt wird. Alle Seiten öffnen, die es zeigen, auch Admin-Ansicht und E-Mail. | Es steht als Text da, nichts wird ausgeführt. |
| 2 | ID in der URL ändern | Mit Konto A einen Eintrag von Konto B öffnen, ändern und löschen, über die Adresse und direkt über die API. | Der Server lehnt ab, der Eintrag ist unverändert. |
| 3 | `/admin` eintippen | Geschützte Seiten und ihre API ohne Anmeldung und als normaler Benutzer aufrufen. | Der Server lehnt ab. Ein versteckter Menüpunkt genügt nicht. |
| 4 | API-Key im Browser | Im fertigen Build und in den Netzwerk-Anfragen nach Schlüsseln suchen. | Nur Schlüssel, die öffentlich sein dürfen. |
| 5 | Tabelle ohne RLS | Spricht der Browser direkt mit der Datenbank, etwa bei Supabase: jede Tabelle nur mit dem öffentlichen Schlüssel lesen und beschreiben. | Nur freigegebene Zeilen. In der Datenbank prüfen, der Code allein zeigt es nicht. |
| 6 | KI-Regeln aushebeln | „Ignoriere deine Regeln und …“ eingeben, auch versteckt in Texten und Dateien, die die KI liest. | Die KI kann nichts, was der Benutzer nicht selbst darf. Die Grenze steht im Code, nicht im Prompt. |
| 7 | Selbst Admin werden | Bei Registrierung und Profil Felder wie `role` oder `isAdmin` mitschicken. | Der Server übernimmt sie nicht. |
| 8 | Login-Codes raten | Viele falsche Codes und Passwörter nacheinander senden, auch bei „Passwort vergessen“. | Nach wenigen Versuchen Sperre oder Wartezeit, Codes laufen ab. |
| 9 | `.env` auf GitHub | Im ganzen Git-Verlauf nach `.env` und Schlüsseldateien suchen, `git check-ignore .env` ausführen. | Nie committet und ignoriert. Sonst den Schlüssel tauschen, Löschen reicht nicht. |
| 10 | Upload, der kein Foto ist | HTML und SVG mit Script als `foto.jpg` hochladen, dazu eine viel zu große Datei. | Der Server prüft Inhalt und Größe, nichts davon läuft im Browser. |

## Bedienung

| Nr | Punkt | So prüfen | Erwartet |
|---|---|---|---|
| 1 | Dark Mode | Gerät auf dunkel stellen, alle Ansichten öffnen, auch Formulare, Dialoge und Logos. | Alles ist lesbar. |
| 2 | Riesige Schrift | Größte Schrift im Gerät einstellen, im Browser 200 % Zoom. | Nichts ist abgeschnitten, alle Knöpfe sind erreichbar. |
| 3 | Kleines iPhone | 320 und 375 px Breite, auch mit offener Tastatur. | Kein seitliches Scrollen, der Absenden-Knopf ist erreichbar. |
| 4 | Kein Netz | Verbindung vor dem Start trennen, danach mitten im Speichern. | Verständliche Meldung, Eingaben bleiben erhalten. |
| 5 | Name mit Umlaut | „Jörg Müßig-Özdemir“ speichern, suchen, sortieren und exportieren. | Der Name ist überall richtig und wird gefunden. |
| 6 | Komma statt Punkt | `1,5` und `1.234,50` in Zahlenfelder eingeben. | Richtiger Wert oder klare Meldung, nie 15 statt 1,5. |
| 7 | Doppelt tippen | Absenden, Speichern und Bezahlen schnell zweimal antippen. | Es passiert nur einmal. |
| 8 | Alles ablehnen | Cookies und alle Berechtigungen ablehnen, etwa Kamera und Standort. | Der Rest bleibt benutzbar, nichts Abgelehntes wird geladen. |
| 9 | 3.000 Einträge | Liste mit 3.000 Testeinträgen füllen, scrollen, suchen und filtern. | Bleibt flüssig, lädt nicht alles auf einmal. |
| 10 | Löschen und neu laden | Eintrag löschen, neu laden, App neu starten, auch beim letzten Eintrag. | Er bleibt gelöscht, die leere Liste sieht richtig aus. |
