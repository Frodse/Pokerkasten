/* Welche Version des Spielbildschirms, pro Gerät. Ohne Zusatz gilt Version 3
   (v3/konzept.md). `?ui=1` ist der Notausgang ins alte Design und bleibt im
   localStorage gemerkt, bis `?ui=3` wieder zurückschaltet. `?ui=2` zeigt
   Version 2 nur für diesen Aufruf (zum Ansehen); eine früher über den
   Beta-Knopf gemerkte „2“ zählt nicht mehr, solche Handys landen in Version 3. */

const KEY = "pokerkasten-ui";

// Reine Entscheidung: Link-Zusatz und gemerkter Wert → angezeigte Version und was zu merken ist
export function pickUi(want, stored) {
  if (want === "1" || want === "3") return { ui: want, store: want };
  if (want === "2") return { ui: "2", store: null };
  if (stored === "1") return { ui: "1", store: null };
  return { ui: "3", store: null };
}

function read() {
  try {
    const url = new URL(window.location.href);
    const want = url.searchParams.get("ui");
    const { ui, store } = pickUi(want, window.localStorage.getItem(KEY));
    if (store) window.localStorage.setItem(KEY, store);
    if (want !== null) {
      url.searchParams.delete("ui");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    return ui;
  } catch (e) {
    return "3";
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
