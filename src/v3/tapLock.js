/* Sperre für neue Knöpfe im unteren Kasten (v3/konzept.md 4): Ein Knopf, der
   gerade erschienen ist oder gerade auf „Wirklich?“ umgesprungen ist, reagiert
   erst nach LOCK_MS. Sonst landet der zweite Tipp eines Doppeltipps auf dem
   neuen Knopf (z. B. „Bereit“ → Call). Der Doppeltipp auf die Fläche ist davon
   nicht betroffen. */

export const LOCK_MS = 400;

// Darf ein Tipp zum Zeitpunkt `now` zählen, wenn der Knopf seit `since` so dasteht?
export const tapOpen = (since, now, ms = LOCK_MS) => now - since >= ms;

// Neuer Startzeitpunkt der Sperre: beim Erscheinen (prev === undefined) und wenn
// `key` auf einen neuen, gesetzten Wert springt (z. B. auf „Wirklich?“).
// Zurück auf einen leeren Wert (Rückfrage aufgehoben) sperrt nicht.
export const lockSince = (since, prevKey, key, now) =>
  prevKey === undefined || (key && key !== prevKey) ? now : since;
