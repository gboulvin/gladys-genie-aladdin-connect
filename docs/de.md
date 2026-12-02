# Genie Aladdin Connect

Genie-Aladdin-Connect-Garagentore in Gladys öffnen, schließen und überwachen.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Genie Aladdin Connect** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und geben Sie E-Mail und Passwort Ihres Aladdin-Connect-Kontos ein. **Verbindung testen** prüft sie. Das Aktualisierungsintervall beträgt mindestens eine Minute. Unterstützt werden nur Tore Ihres eigenen Kontos (keine geteilten), und alles läuft über die Cloud: ohne Internet sind die Tore weder sichtbar noch steuerbar. Das Feld _API-Adresse_ enthält den Cloud-Endpunkt; behalten Sie den Standardwert.

## Verwendung

Öffnen Sie den Reiter **Suche**: Jedes Tor des Kontos wird als Gerät mit drei Funktionen angeboten: das Tor (öffnen/schließen), ein Sensor _offen_ (aktiv, sobald das Tor nicht ganz geschlossen ist) und, falls der Antrieb ihn meldet, der Ladestand der Notfallbatterie. Fügen Sie sie Ihren Dashboards und Szenen hinzu. Der Zustand wird höchstens einmal pro Minute gelesen (Gladys fragt minütlich ab); ein Befehl zeigt sofort _öffnet_ oder _schließt_, die nächste Abfrage bestätigt es.

## Szenen und Dashboards

**Auslöser** _Garagentor geöffnet oder geschlossen_: wird ausgelöst, wenn ein Tor das Öffnen oder Schließen beendet hat (nicht beim Neustart, nicht während der Bewegung). Filtern Sie nach Tor und neuem Zustand; die Szene erhält die Variablen `door` und `state`.

**Aktionen** _Garagentor öffnen_ und _Garagentor schließen_: senden den Befehl an das gewählte Tor und liefern Name und Zustand.

**Widget** _Garagentore_: Zustand jedes Tors (höchstens vier) mit Öffnen- oder Schließen-Schaltfläche. Öffnen verlangt eine Bestätigung.

Ein Garagentor aus einer Szene zu öffnen ist eine physische Handlung: prüfen Sie, wer Ihre Szenen starten darf.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-genie-aladdin-connect/issues). Veröffentlichen Sie nie Ihr Passwort oder Token in einem Issue.
