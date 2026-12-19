# Dead Internet Radio

## Beat wheel checkout

The daily wheel is a free promotional spin. It gives one beat result and one
discount per browser per 24 hours. A purchase is optional and the result screen
states the 100,000-stream license.

Create one Stripe Payment Link for every beat in `shop.json`, enable promotion
codes on those links, and put the link in that beat's `paymentLink` field.
Then create Stripe promotion codes for 10%, 20%, 30%, and 50% and put their
exact codes in the `promoCodes` object. The site appends Stripe's
`prefilled_promo_code` parameter automatically.

The static site limit is convenience-only: a visitor can clear browser storage.
For tamper-proof one-spin enforcement, issue verified discount codes from a
serverless function backed by a customer/session database before production.

## Local admin testing

Run a local HTTP server from this folder and open `/admin.html`. The controls
only activate on `localhost`, `127.0.0.1`, or `::1`; they allow previewing every
beat and clearing the browser's 24-hour test lock. The deployed page exposes an
offline screen because authentication cannot be secured with GitHub Pages
alone. A production admin area requires server-side identity and authorization.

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
