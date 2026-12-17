# Dead Internet Radio

## Musik veröffentlichen

1. Kopiere deine eigenen oder lizenzierten Audiodateien in `music/`.
2. Trage die Dateipfade in `playlist.json` ein:

```json
{
  "tracks": [
    "music/track-01.mp3",
    "music/track-02.ogg"
  ]
}
```

3. Lade alle Dateien in ein GitHub-Repository hoch.
4. Öffne im Repository **Settings → Pages**.
5. Wähle unter **Build and deployment**:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/ (root)`
6. Nach der Veröffentlichung erhältst du eine öffentliche `github.io`-Adresse.

Besucher müssen einmal auf **PLAY** klicken, weil aktuelle Browser automatische Wiedergabe mit Ton blockieren. Danach läuft die veröffentlichte Playlist endlos im Shuffle-Modus.

GitHub-Dateien sind öffentlich einsehbar. Veröffentliche deshalb nur Musik, für die du die nötigen Rechte besitzt, und halte einzelne Dateien unter 100 MB.
