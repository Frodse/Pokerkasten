/* Welche Version des Spielbildschirms, pro Gerät. `?ui=2` schaltet Version 2
   an, `?ui=3` Version 3 (v3/konzept.md), `?ui=1` wieder ab; gemerkt im
   localStorage, damit es auch nach dem Neuladen gilt. */

const KEY = "pokerkasten-ui";

function read() {
  try {
    const url = new URL(window.location.href);
    const want = url.searchParams.get("ui");
    if (want === "1" || want === "2" || want === "3") {
      window.localStorage.setItem(KEY, want);
      url.searchParams.delete("ui");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    return window.localStorage.getItem(KEY);
  } catch (e) {
    return null;
  }
}

const UI = read();
export const UI_V2 = UI === "2";
export const UI_V3 = UI === "3";

// Umschalten aus den Einstellungen; lädt neu, damit alles im passenden Aussehen startet
export function switchUi(version) {
  try { window.localStorage.setItem(KEY, String(version)); } catch (e) { /* dann nur bis zum Neuladen */ }
  window.location.reload();
}
