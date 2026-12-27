/* Alle Texte der Oberfläche (docs/design.md, Kap. 7). Keine Texte direkt in
   Komponenten. Ton: kurz, freundlich, trocken, familientauglich, ohne Emojis.

   standard  – übliche Poker-Begriffe
   beginner  – Anfängermodus (Feld `noob`), überschreibt nur Beschriftungen
   common    – alles, was in beiden Modi gleich ist

   Texte aus dem Rechenkern (Hinweise, Ansagen, Ergebnistexte) und Fehler
   vom Server kommen unverändert von dort. */

const nf = new Intl.NumberFormat("de-DE");
export const num = (n) => nf.format(n);

export const standard = {
  fold: "Fold",
  check: "Check",
  call: (amt, allIn) => `Call ${num(amt)}${allIn ? " (All-In)" : ""}`,
  raise: "Raise",
  allIn: (amt) => `All-In ${num(amt)}`,
  allInConfirm: (amt) => `Wirklich All-In (${num(amt)})? Nochmal tippen`,
  raiseLabel: "Raise auf (gesamt diese Runde)",
  raiseConfirm: (amt) => `Raise auf ${num(amt)}`,
  toCall: (amt) => `${num(amt)} zum Callen`,
};

export const beginner = {
  fold: "Aufgeben",
  check: "Schieben (gratis)",
  call: (amt, allIn) => `Mitgehen – zahle ${num(amt)}${allIn ? " (alles!)" : ""}`,
  raise: "Mehr setzen",
  allIn: (amt) => `Alles rein (${num(amt)})`,
  allInConfirm: standard.allInConfirm,
  raiseLabel: "Auf wie viel willst du insgesamt erhöhen?",
  raiseConfirm: (amt) => `Setzen: ${num(amt)}`,
  toCall: (amt) => `${num(amt)} zum Mitgehen`,
  explainBet: (amt) => `Jemand hat gesetzt. Willst du dabei bleiben, musst du ${num(amt)} zahlen. Sonst: Karten weglegen (kostet nichts mehr) – oder selbst erhöhen.`,
  explainFree: "Niemand hat gesetzt. Du kannst gratis schieben und die nächste Karte sehen – oder selbst Chips setzen.",
  raiseExplain: "Die Zahl ist dein Gesamteinsatz in dieser Setzrunde – nicht was du zusätzlich drauflegst.",
};

// Beschriftungen je nach Modus der Person, die gerade handelt
export const labels = (noob) => (noob ? beginner : standard);

// Dealer deckt auf (DL): was vor Flop, Turn und River auf den Tisch kommt
const DEAL_WHAT = [null, "Decke 3 Karten auf", "Decke die 4. Karte auf", "Decke die 5. Karte auf"];
const DEAL_OTHER = [null, "deckt 3 Karten auf", "deckt die 4. Karte auf", "deckt die 5. Karte auf"];

export const common = {
  appName: "pokerkasten",
  close: "Schließen",
  back: "Zurück",
  confirm: "Bestätigen",
  busy: "Moment …",
  cancel: "Abbrechen",
  noConnection: "Keine Verbindung zum Server. Bitte nochmal versuchen.",
  offline: "Keine Verbindung – was du siehst, ist vielleicht nicht aktuell. Die App versucht es weiter.",

  // Startseite und lokales Menü
  join: "Beitreten",
  tableCode: "Tisch-Code",
  yourName: "Dein Name",
  namePlaceholder: "Name",
  noTableWithCode: "Kein laufender Tisch mit diesem Code.",
  joinRunning: "Hier läuft schon ein Spiel – du spielst ab der nächsten Hand mit.",
  createOnline: "Online-Tisch erstellen",
  playLocal: "Lokal spielen (ein Handy für alle)",
  backToTable: "Zurück an deinen Tisch",
  localTitle: "Ein Handy für alle",
  savedFound: (hand, n) => `Gespeicherte Session gefunden – Hand #${hand}, ${n} Spieler.`,
  savedNone: "Keine alte Session vorhanden.",
  savedSearching: "Suche gespeicherte Session …",
  resumeSession: "Alte Session fortsetzen",
  newSession: "Neue Session",
  backToStart: "Zurück zur Startseite",

  // Online-Tisch: Erstellen, Laden
  createTitle: "Online-Tisch erstellen",
  createHint: "Jeder spielt am eigenen Handy. Du bekommst einen Code, den du den anderen sagst.",
  createButton: "Tisch erstellen",
  notConfigured: "Der Online-Tisch ist auf diesem Gerät noch nicht eingerichtet.",
  connecting: "Verbinde mit deinem Tisch …",
  connectFailed: "Verbindung fehlgeschlagen",
  retry: "Nochmal versuchen",
  toStart: "Zur Startseite",

  // Lobby
  codeHint: "Schick den Link oder lass den QR-Code scannen. Ohne Link tippen die anderen den Code auf der Startseite unter „Beitreten“ ein.",
  installApp: "App installieren",
  installHint: "Liegt dann auf dem Homescreen und startet wie eine App, auch ohne Internet.",
  installIosBefore: "Als App nutzen: Tippe unten auf",
  installIosShare: "Teilen",
  installIosAfter: "→ „Zum Home-Bildschirm“.",
  invite: "Einladen",
  inviteTitle: (code) => `Einladen · Code ${code}`,
  inviteWhatsApp: "In WhatsApp teilen",
  inviteCopy: "Link kopieren",
  inviteCopied: "Link kopiert",
  inviteText: (url, code) => `Komm an meinen Pokertisch: ${url} (Code ${code})`,
  inviteQr: (code) => `QR-Code zum Beitreten an Tisch ${code}`,
  atTable: (n) => `Am Tisch · ${n} von 9`,
  rules: "Regeln",
  withMoney: "Mit Geld",
  withoutMoney: "Ohne Geld",
  rateEuro: "Kurs: €",
  rateChips: "= Chips",
  suggestChips: "Vorschlag Start-Chips",
  startChips: "Start-Chips",
  smallBlind: "Small Blind",
  buyInEuroLabel: "Buy-in in € (für die Start-Chips)",
  // Regel-Karte (Setup und Lobby)
  rulesChange: "Ändern",
  rulesDone: "Fertig",
  drinksLabel: "Getränkerunde",
  blindsUpLabel: "Blinds verdoppeln",
  everyHands: (n) => (n > 0 ? `alle ${n} ${n === 1 ? "Hand" : "Hände"}` : "aus"),
  bigBlindIs: (bb) => `Big Blind ${num(bb)}`,
  sumChips: (chips) => `${num(chips)}\u00a0Chips`,
  sumBlinds: (sb) => `Blinds ${num(sb)}/${num(sb * 2)}`,
  sumEuro: (euro) => `${euro}\u00a0€`,
  sumRate: (euro, chips) => `${euro}\u00a0€ = ${num(chips)}\u00a0Chips`,
  sumNoMoney: "ohne Geld",
  sumDrinks: (n) => (n > 0 ? `Getränkerunde alle ${n === 1 ? "Hand" : `${n} Hände`}` : "keine Getränkerunde"),
  sumBlindsUp: (n) => (n > 0 ? `Blinds steigen alle ${n === 1 ? "Hand" : n}` : "Blinds bleiben"),
  removeRow: (name) => `${name} entfernen`,
  beginnerFor: (name) => `Anfänger: ${name}`,
  bigBlindHint: (bb) => `Big Blind = ${num(bb)}. Wer die meisten Chips hat, holt die Getränkerunde.`,
  moneyHint: "Jeder tippt seinen Buy-in in € ein, der Kurs rechnet ihn in Chips um.",
  noMoneyHint: "Jeder tippt seine Start-Chips ein, am Ende gibt es keine Abrechnung in €.",
  waitForAdmin: "Warte, bis ein Admin das Spiel startet …",
  waitForPlayers: "Warte auf Mitspieler …",
  startGame: (n) => `Spiel starten (${n} Spieler)`,
  toStartKeepSeat: "Zur Startseite (dein Platz bleibt)",
  toStartKeepGame: "Zur Startseite (Spiel bleibt gespeichert)",
  leaveTable: "Tisch verlassen",
  leaveTableConfirm: "Wirklich verlassen? Nochmal tippen",

  // Buy-in
  yourBuyIn: "Dein Buy-in",
  rebuyLabel: "Rebuy",
  inEuro: "in €",
  inChips: "in Chips",
  buyInChips: (chips, euro, rateChips) => `= ${num(chips)} Chips (Kurs ${euro} € = ${num(rateChips)} Chips)`,
  buyInNoMoney: "Es wird ohne Geld gespielt – nur Chips.",
  buyInEuroShort: (euro) => `${euro} €`,
  buyInChipsShort: (chips) => `${num(chips)} Chips`,

  // Setup (Einzel-Handy)
  players: "Spieler",
  playerPlaceholder: (i) => `Spieler ${i}`,
  addPlayerRow: "+ Spieler",
  remove: "Entfernen",
  beginner: "Anfänger",
  beginnerHint: "Anfänger – erklärt die Knöpfe in einfacher Sprache, nur wenn diese Person dran ist.",
  startRound: "Runde starten",

  // Spieltisch
  undo: "Rückgängig",
  pot: "Pot",
  mainPot: "Main Pot",
  sidePot: (i) => `Side Pot ${i}`,
  headLine: (hand, sb, bb, dealer) => `Hand ${hand} · Blinds ${num(sb)}/${num(bb)} · Dealer ${dealer}`,
  blindsRiseIn: (n) => ` · steigen in ${n}`,
  phoneTo: (name) => `Handy an ${name}`,
  yourTurn: "Du bist dran.",
  isTurn: (name) => `${name} ist dran.`,
  noBet: "Kein Einsatz offen",
  doubleTapHint: "Doppel-Tipp auf den Hintergrund = Check",
  doubleTapNotice: (name) => `${name} checkt (Doppel-Tipp)`,
  shortAllInHint: "Kurzes All-In vor dir: nur Call oder Fold.",
  // Dealer deckt auf (DL, nur online)
  dealYou: (phase) => `Du bist Dealer: ${DEAL_WHAT[phase]}.`,
  dealOther: (name, phase) => `${name} ${DEAL_OTHER[phase]}.`,
  dealButton: "Liegt",
  dealMayToo: "Liegt es schon? Dann kannst du auch tippen.",
  noOpponentHint: "Alle anderen sind all-in: nur Call oder Fold.", // M8
  pauseHint: "Pause = setzt ab der nächsten Hand aus",
  pause: "Pause",
  resume: "Fortsetzen",
  quick: { min: "Min", half: "½ Pot", twoThirds: "⅔ Pot", pot: "Pot", max: "Max" },
  bets: (amt) => `setzt ${num(amt)}`,
  spectator: "Du hast den Tisch verlassen und schaust nur noch zu. Dein Stack zählt in der Bilanz.",
  yourChips: "Deine Chips",
  yourFinal: "Dein Endstand",
  yourBet: (amt) => `${num(amt)} gesetzt`,

  // Uhr (online, Admin)
  clockStart: (who) => `Uhr starten (30 s) für ${who}`,
  clockYou: "dich",
  clockStop: "Uhr stoppen",
  clockSeconds: (s) => `${s} s`,
  clockThen: (fold, mine, name) => `Danach ${fold ? "Fold" : "Check"} – außer ${mine ? "du tippst" : `${name} tippt`} vorher.`,

  // Badges
  badge: {
    dealer: "Dealer", allIn: "All-In", pause: "Pause", pauseNext: "Pause ab nächster Hand", fold: "Fold",
    out: "Raus", you: "Du", admin: "Admin", beginner: "Anfänger", left: "Verlassen", inHand: "In der Hand", ready: "Bereit",
  },

  // Ansage
  tapToContinue: "Tippen zum Weiterspielen",

  // Showdown
  runout: "Alle All-In / nur einer kann noch setzen → Dealer deckt die restlichen Karten auf.",
  compareCards: "Karten vergleichen – wer gewinnt diesen Pot? (Split: mehrere antippen)",
  compareCardsOnline: "Karten vergleichen – wer gewinnt diesen Pot? (Split: mehrere antippen). Wer noch Karten hat, bestätigt danach.",
  comparingAtTable: "Am Tisch werden die Karten verglichen …",
  winner: "Gewinner",
  awardPot: (n) => `Pot vergeben (${n} Gewinner)`,
  awardSure: (names, n, amt) => `${names} ${n > 1 ? "bekommen je" : "bekommt"} ${num(amt)} Chips – sicher?`,
  pickWinner: "Gewinner antippen",
  propose: (names, n) => `Vorschlagen: ${names} ${n > 1 ? "teilen sich" : "gewinnt"} den Pot`,
  proposalGets: (n, amt, by) => `${n > 1 ? "bekommen je" : "bekommt"} ${num(amt)} Chips – Vorschlag von ${by}`,
  someone: "Jemand",
  agrees: "stimmt",
  waits: "wartet …",
  awardWhenAll: "Vergeben wird, sobald alle mit Karten zugestimmt haben.",
  agree: "Stimmt",
  disagree: "Stimmt nicht",
  withdraw: "Vorschlag zurückziehen",
  rejectAfter: "Doch nicht – Vorschlag ablehnen",
  forceAward: (missing) => `Trotzdem vergeben (Admin) – ${missing} fehlt`,

  // Hand-Ende
  handOver: (n) => `Hand ${n} beendet`,
  winsHand: (name, amt) => `${name} gewinnt ${num(amt)}`,
  splitHand: (names, amt) => `${names} teilen ${num(amt)}`,
  winHands: (names) => `${names} gewinnen`,
  foldWin: "Alle anderen haben gefoldet.",
  drinksRound: "Getränkerunde",
  drinksLeader: (name, chips) => `${name} führt mit ${num(chips)} Chips und holt die Runde.`,
  rebuy: "Rebuy",
  rebuyOpen: "Rebuy …",
  rebuyDefault: (label) => `Rebuy (${label})`,
  buyNow: "Einkaufen",
  blindsRise: (sb, bb) => `Nächste Hand steigen die Blinds auf ${num(sb)}/${num(bb)}.`,
  // Z6/Z7: warum die nächste Hand nicht starten kann
  needTwoPaused: "Mindestens 2 Spieler müssen aktiv sein – Pause aufheben.",
  needTwoChips: "Nur noch einer hat Chips. Weiter geht es mit Rebuy oder einem neuen Spieler – sonst Abend beenden.",
  needTwoChipsOnline: "Nur noch einer hat Chips. Weiter geht es mit Rebuy oder wenn jemand mit dem Code beitritt – sonst Abend beenden.",
  nextHand: "Nächste Hand – Dealer wandert",
  ready: "Bereit für die nächste Hand",
  readyDone: "Du bist bereit (nochmal tippen = doch nicht)",
  sittingOut: "Du setzt gerade aus – mit Fortsetzen bzw. Rebuy bist du ab der nächsten Hand wieder dabei.",
  waitingFor: (names) => `Die nächste Hand startet, sobald alle bereit sind. Warten auf: ${names}`,
  forceStart: "Trotzdem starten (Admin)",
  endEvening: "Abend beenden → Bilanz",
  endEveningConfirm: "Wirklich Abend beenden? Nochmal tippen",

  // Bilanz und Abrechnung
  winsEvening: (name) => `${name} gewinnt den Abend`,
  chipsResult: (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(n))} Chips`,
  balance: "Endbilanz",
  finalLine: (fin, bought) => `${num(fin)} Chips · ${num(bought)} eingekauft`,
  rateLine: (euro, chips) => `Buy-in ${euro} = ${num(chips)} Chips`,
  noMoneyLine: "Ohne Geld gespielt – nur Chips.",
  settle: "Abrechnen",
  allSquare: "Alle sind quitt – niemand muss etwas überweisen.",
  transfers: (n) => `${n} ${n === 1 ? "Überweisung" : "Überweisungen"} – danach sind alle quitt.`,
  backToBalance: "Zurück zur Bilanz",
  newGame: "Neues Spiel",
  doneToStart: "Fertig – zurück zum Start",

  // Spielerverwaltung
  manageTitle: "Spieler",
  seatOrderHint: "Reihenfolge = Sitzreihenfolge am Tisch (im Uhrzeigersinn). Danach laufen Dealer, Blinds und Züge.",
  up: "Hoch",
  down: "Runter",
  admin: "Admin",
  removeMidHandHint: "Entfernen mitten in der Hand wirkt wie ein Fold – bereits gesetzte Chips bleiben im Pot.",
  addPlayerTitle: "Spieler hinzufügen",
  name: "Name",
  newNamePlaceholder: "Wer kommt dazu?",
  buyInChipsLabel: "Buy-in (Chips)",
  addPlayer: "Hinzufügen – spielt ab nächster Hand",
  onlineManageTitle: (code) => `Spieler · Code ${code}`,
  lateJoinHint: "Wer später kommt, bekommt über „Einladen“ den Link oder tippt den Code auf der Startseite ein und spielt ab der nächsten Hand mit.",
  adminsAre: (names) => `Admins: ${names || "–"}.`,
  adminCan: "Als Admin kannst du Plätze tauschen, Spieler entfernen und Admins ernennen oder abwählen.",
  adminsCan: "Admins können Plätze tauschen, Spieler entfernen und weitere Admins ernennen.",
  leaveMe: "Ich verlasse den Tisch",
  leaveMeConfirm: "Wirklich gehen? Dein Stack zählt in der Bilanz. Nochmal tippen",
  toggleAdminOn: "Zum Admin machen",
  toggleAdminOff: "Admin-Rolle wegnehmen",

  // Slides und Tab-Leiste (docs/design.md Kap. 13)
  tabsLabel: "Bereiche",
  tabs: { players: "Spieler", table: "Tisch", ranking: "Rangliste", hands: "Hände" },
  tableHead: (hand, phase, sb, bb) => `Hand ${hand} · ${phase} · Blinds ${num(sb)}/${num(bb)}`,
  phaseShowdown: "Showdown",
  handLabel: (n) => `Hand ${n}`,
  riseIn: (n) => `steigen in ${n}`,
  blindsPillLabel: (pair) => `Blinds ${pair}`,
  // Letzte Aktion unter den Kacheln
  lastAct: {
    fold: (name) => `${name} foldet`,
    check: (name) => `${name} checkt`,
    call: (name, amt) => `${name} callt ${num(amt)}`,
    raise: (name, amt) => `${name} erhöht auf ${num(amt)}`,
    allIn: (name, amt) => `${name} geht all-in (${num(amt)})`,
  },
  phaseHandEnd: "Hand-Ende",
  tile: {
    bets: (amt) => `setzt ${num(amt)}`, allIn: (amt) => `all-in ${num(amt)}`, out: "raus", pause: "Pause",
    check: "check", call: (amt) => `call ${num(amt)}`, raise: (amt) => `erhöht ${num(amt)}`, won: (amt) => `+${num(amt)}`,
    fold: "fold", ready: "bereit", agrees: "stimmt", waits: "wartet", you: "du", dealer: "D", dealerLabel: "Dealer",
  },
  yourStack: "Dein Stack",
  lieDownSlides: "Leg das Handy ruhig hin. Wenn du dran bist, springt es von selbst auf den Tisch.",
  pauseFromNext: "Pause gilt ab der nächsten Hand.",
  rowMore: (name) => `Mehr für ${name}`,
  rankingTitle: "Rangliste",
  rankingHint: "Nach Chips, Stand jetzt. Pausierte zählen mit.",
  drinksNext: (hand, name) => `Getränkerunde nach Hand ${hand} – wenn es so bleibt, holt ${name}.`,
  blindsCard: (k, handEnd, from, to) =>
    `Blinds steigen ${k === 1 ? (handEnd ? "ab der nächsten Hand" : "nach dieser Hand") : `in ${k} Händen`} – von ${from} auf ${to}.`,
  blindsPair: (s, b) => `${num(s)}/${num(b)}`,

  // Tisch-Anzeige (Kap. 14)
  displayConnect: "Als Tisch-Anzeige verbinden",
  displayTitle: "Tisch-Anzeige",
  displayHint: "Dieses Gerät liegt in der Mitte und zeigt den Tisch für alle. Es spielt nicht mit und kann nichts auslösen.",
  displayButton: "Verbinden",
  displayJoin: (code) => `Tritt bei mit Code ${code}`,
  displayDisconnect: "Anzeige trennen",
  displayDisconnectConfirm: "Wirklich trennen?",
  showCards: "Karten zeigen",
  isTurnShort: "ist dran",
  chipsToggle: "Chips anzeigen",
  chipsToggleHint: "Zeigt Pot und eigenen Stack zusätzlich als Chipstapel. Gilt nur für dieses Handy.",

  // Hand-Rangfolge
  handsTitle: "Rangfolge der Hände",
  handsHint: "1 schlägt alles. Ausgegraute Karten sind nur Beiwerk (Kicker).",

  // Icons (Bildschirmleser)
  aria: {
    pause: "Pause", resume: "Fortsetzen", warning: "Hinweis", less: "Weniger", more: "Mehr",
    lessOf: (what) => `${what}: weniger`, moreOf: (what) => `${what}: mehr`,
  },

  // Sitzfarben und ihre Kartenzeichen (docs/design.md 4.2)
  seatColor: {
    "seat-red": "Rot", "seat-blue": "Blau", "seat-green": "Grün", "seat-yellow": "Gelb", "seat-chalk": "Hellgrün",
    "seat-purple": "Lila", "seat-orange": "Orange", "seat-teal": "Türkis", "seat-pink": "Pink",
  },
  suit: { heart: "Herz", spade: "Pik", diamond: "Karo", club: "Kreuz", star: "Stern" },
  seatChip: (color, suit) => `${color} mit ${suit}`,
  colorTakenBy: (label, name) => `${label}, hat ${name}`,
  yourColor: "Deine Farbe",
  pickColor: "Farbe wählen",
  pickColorFor: (name) => `Farbe für ${name} wählen`,
  changeColor: "Eigene Farbe ändern",
  colorHint: "Tipp auf deinen Kreis, um die Farbe zu wechseln.",
  codeDigit: (i) => `Ziffer ${i} vom Tisch-Code`,
  nextUp: "Du bist als Nächstes dran",

  // Lautstärke und Momente (Kap. 9)
  volume: "Lautstärke",
  quiet: "Ruhig",
  loud: "Laut",
  volumeHint: "Laut: Konfetti und große Momente bei All-In, Ausscheiden und Sieg. Gilt für alle am Tisch.",
  moment: {
    allIn: { big: "ALL-IN.", line: (name, amt) => `${name} setzt ${num(amt)}.` },
    out: { big: "RAUS.", line: (name) => `${name} ist ausgeschieden. Rebuy?` },
    win: { big: "1.", line: (name) => `${name} gewinnt den Abend.` },
  },
  thinking: (name) => `${name} überlegt noch.`,
  pricier: (sb, bb) => `Es wird teurer: ${num(sb)}/${num(bb)}.`,
};

/* Hand-Rankings: [Wert, Farbe, dim?] — Farbe r = rot */
export const HANDS = [
  { n: "Royal Flush", d: "10 bis Ass, gleiche Farbe", c: [["10","♥","r"],["J","♥","r"],["Q","♥","r"],["K","♥","r"],["A","♥","r"]] },
  { n: "Straight Flush", d: "5 in Reihe, gleiche Farbe", c: [["5","♠"],["6","♠"],["7","♠"],["8","♠"],["9","♠"]] },
  { n: "Vierling (Quads)", d: "4 gleiche Werte", c: [["9","♠"],["9","♥","r"],["9","♦","r"],["9","♣"],["K","♠","","dim"]] },
  { n: "Full House", d: "Drilling + Paar", c: [["Q","♠"],["Q","♥","r"],["Q","♦","r"],["7","♣"],["7","♠"]] },
  { n: "Flush", d: "5 gleiche Farbe, egal welche Werte", c: [["2","♦","r"],["6","♦","r"],["9","♦","r"],["J","♦","r"],["A","♦","r"]] },
  { n: "Straße (Straight)", d: "5 in Reihe, Farben gemischt", c: [["4","♣"],["5","♦","r"],["6","♠"],["7","♥","r"],["8","♣"]] },
  { n: "Drilling (Trips)", d: "3 gleiche Werte", c: [["8","♠"],["8","♥","r"],["8","♦","r"],["K","♣","","dim"],["3","♠","","dim"]] },
  { n: "Zwei Paare", d: "2 × 2 gleiche Werte", c: [["J","♠"],["J","♥","r"],["4","♦","r"],["4","♣"],["A","♠","","dim"]] },
  { n: "Ein Paar (Pair)", d: "2 gleiche Werte", c: [["10","♠"],["10","♥","r"],["K","♦","r","dim"],["7","♣","","dim"],["2","♠","","dim"]] },
  { n: "High Card", d: "Nichts davon – höchste Karte zählt", c: [["A","♠"],["Q","♦","r","dim"],["9","♣","","dim"],["6","♥","r","dim"],["3","♠","","dim"]] },
];

/* Version 2: Spielbildschirm „Filz und Chips“ (docs/design.md Kap. 16) */
export const v2 = {
  pot: "Pot",
  toCall: (amt) => `${num(amt)} zum Mitgehen`,
  noBet: "Nichts zu zahlen",
  yourTurn: "Du bist dran",
  isTurn: (name) => `${name} ist dran`,
  yourChips: (amt) => `Deine Chips: ${num(amt)}`,
  spectator: "Du schaust zu.",
  // Chipwert auf dem Chip, kurz genug für die Mitte
  chipValue: (v) => (v >= 1e6 ? `${num(+(v / 1e6).toFixed(1))}M` : v >= 1e4 ? `${num(+(v / 1e3).toFixed(1))}K` : `${v}`),
  chipsMore: (n) => `×${n}`,
  role: { dealer: "Dealer", sb: "Small Blind", bb: "Big Blind" },
  // Setzen (Kap. 16): was aus den gewählten Chips wird
  betCall: "Mitgehen",
  betOpen: (amt) => `Setzen: ${num(amt)}`,
  betRaise: (amt) => `Erhöhen auf ${num(amt)}`,
  betAllIn: "All-In",
  betNeedCall: (amt) => `${num(amt)} zum Mitgehen`,
  betNeedMin: (amt) => `Mindestens ${num(amt)}`,
  swipeUp: "Nach oben wischen",
  confirmBet: "Setzen",
  tapBack: "Antippen legt zurück",
  callButton: (amt, allIn) => (allIn ? `Mitgehen ${num(amt)} (All-In)` : `Mitgehen ${num(amt)}`),
  checkButton: "Check",
  pickHint: "Chips antippen, dann nach oben wischen",
  foldPull: "Weiter ziehen zum Aussteigen",
  foldRelease: "Loslassen = Aussteigen",
  noCheck: (amt) => `Check geht nicht – ${num(amt)} zum Mitgehen`,
  wait: "Moment …",
  // Spieler am Rand: letzter Zug als Sprechblase, ohne Zahl
  move: { check: "Check", call: "Call", raise: "Raise", fold: "Fold", allIn: "All-In" },
  initials: (name) => name.trim().slice(0, 2),
  seatLabel: (name, move, turn) => [name, move, turn && "ist dran"].filter(Boolean).join(", "),
  youDealer: "Du bist Dealer",
  turnWithPhase: (phase, who) => `${phase} · ${who}`,
  // Klappmenü oben rechts
  menuOpen: "Menü öffnen",
  menuClose: "Menü schließen",
  menu: { players: "Spieler", ranking: "Stand", settings: "Einstellungen", hands: "Karten-Info" },
  back: "Zurück",
  settingsTitle: "Einstellungen",
  oldDesign: "Altes Design",
  tryNew: "Neue Version testen (Beta)",
  tryNewOn: "Neue Version ist an",
  tryNewHint: "Gilt nur auf diesem Handy und nur am Online-Tisch während der Setzrunden. Zurück über Menü → Einstellungen → Altes Design.",
  oldDesignHint: "Zurück zum bisherigen Spielbildschirm, auf diesem Handy. Mit ?ui=2 im Link wieder zu Version 2.",
  playersTitle: "Spieler",
  you: "du",
  previewNote: "Vorschau: hier stehen online die Knöpfe für Pause, Admin und Einladen.",

  yourRoles: (list) => `Du bist ${list}`,
};

// Version 3: „Ein Licht am Tisch“ (v3/konzept.md)
const youOr = (name, me, you) => (name ? `${name} ${me}` : `Du ${you}`);
export const v3 = {
  hand: (n) => `Hand ${n}`,
  blinds: (s, b) => `Blinds ${num(s)}/${num(b)}`,
  pot: "Pot",
  cards: (phase, shown) => `${phase}, ${shown} Karten offen`,
  yourTurn: "Du bist dran",
  isTurn: (name) => `${name} ist dran`,
  nextUp: "Danach bist du dran.",
  outThisHand: "Du bist diese Hand raus.",
  doubleTap: "Doppeltipp = Check",
  noCheck: (amt) => `Check geht nicht, ${num(amt)} zu callen.`,
  raiseFirst: "Erst den Raise zurücknehmen.",
  checkFree: "Check ist gratis.",
  shortAllIn: "Raise geht nach dem kurzen All-in nicht.",
  dealYou: (phase) => DEAL_WHAT[phase],
  dealOther: (name) => `${name} deckt auf`,
  dealThen: "Dann „Liegt“ tippen.",
  dealMayToo: "Liegt es schon? Dann tipp „Liegt“.",
  dealButton: "Liegt",
  noOpponent: "Raise geht nicht, alle anderen sind all-in.", // M8
  noRaise: "Raise ist gerade nicht möglich.",
  yourChips: "Deine Chips",
  youBetLbl: "Du setzt",
  leftOverAmt: (amt) => `Bleiben dir ${num(amt)}`,
  riseIn: (n) => `steigen in ${n}`,
  // Uhr, die ein Admin gestartet hat (Knopf unter dem Menü)
  clockMine: (fold) => `Die Uhr läuft. Danach ${fold ? "Fold" : "Check"}.`,
  clockSecs: (s) => `${s} s`,
  clockStart: (name) => `Uhr starten für ${name}`,
  clockStop: "Uhr anhalten",
  // Anfängermodus: kurze Fassung von beginner.explainBet / explainFree
  explainBet: (amt) => `Mitgehen kostet ${num(amt)}.`,
  explainFree: "Schieben ist gratis.",
  dealer: "Dealer",
  youDealer: "Du bist Dealer",
  stop: { min: "Min", halfPot: "½ Pot", pot: "Pot", pot2: "2× Pot", pot4: "4× Pot", bb3: "3 BB", bb5: "5 BB", allIn: "All-in" },
  less: (amt) => `${num(amt)} weniger`,
  more: (amt) => `${num(amt)} mehr`,
  slider: "Einsatz schieben",
  sliderRaise: (amt) => `Raise auf ${num(amt)}`,
  sliderCall: (amt) => `Call ${num(amt)}`,
  sliderCheck: "Check",
  // Knöpfe; im Anfängermodus mit den Wörtern aus `beginner`
  buttons: (noob) => ({
    fold: noob ? beginner.fold : standard.fold,
    check: noob ? beginner.check : standard.check,
    call: noob ? "Mitgehen" : "Call",
    raise: noob ? beginner.raise : standard.raise,
    raiseTo: noob ? "Erhöhen" : "Raise auf", // Betrag steht darunter; „Erhöhen auf“ passt bei 360 px nicht
    bet: noob ? "Setzen" : "Bet",
    allIn: noob ? "Alles rein" : "All-in",
  }),
  sure: "Wirklich?",
  foldSure: "Trotzdem?",
  folded: "Gefoldet",
  undoFold: "Zurücknehmen",
  // Marke am Sitz
  tag: (kind, amt) => ({
    fold: "Fold", check: "Check", call: `Call ${num(amt)}`, raise: `Raise ${num(amt)}`,
    bet: `Bet ${num(amt)}`, allIn: `All-in ${num(amt)}`, blind: num(amt ?? 0),
  })[kind],
  // Zeile unter dem Pot; name = null heißt „du“
  event: (kind, name, amt) => ({
    deal: youOr(name, "gibt jedem 2 Karten", "gibst jedem 2 Karten"),
    fold: youOr(name, "foldet", "foldest"),
    check: youOr(name, "checkt", "checkst"),
    call: youOr(name, `callt ${num(amt)}`, `callst ${num(amt)}`),
    raise: youOr(name, `erhöht auf ${num(amt)}`, `erhöhst auf ${num(amt)}`),
    bet: youOr(name, `setzt ${num(amt)}`, `setzt ${num(amt)}`),
    allIn: youOr(name, "geht All-in", "gehst All-in"),
  })[kind],
  seatLabel: (name, chips, tag, dealer, turn) =>
    [name, `${num(chips)} Chips`, tag, dealer && "Dealer", turn && "ist dran"].filter(Boolean).join(", "),
  // Schritt 2: Showdown
  whoWins: "Wer gewinnt?",
  whoWinsPot: (label) => `Wer gewinnt den ${label === "main" ? "Main Pot" : label === 1 ? "Side Pot" : `Side Pot ${label}`}?`,
  potName: (label) => (label === "main" ? "Main Pot" : label === 1 ? "Side Pot" : label ? `Side Pot ${label}` : "Pot"),
  pickHow: "Tippe auf die Person. Bei Split erst „Split“.",
  pickSplit: "Split: Tippe auf alle, die teilen.",
  split: "Split",
  iWin: "Ich gewinne",
  pickFirst: "Gewinner wählen",
  giveTo: (amt, who) => `${num(amt)} an ${who}`,
  you: "dich",
  nPlayers: (n) => `${n} Spieler`,
  wins: "Gewinnt",
  showCards: "Karten zeigen",
  runout: "Erst alle 5 Karten aufdecken, dann zeigen.",
  proposal: (by, line) => `${by ?? "Du"}: ${line}.`,
  askAgree: "Stimmt das?",
  confirming: (names, n) => `${names} ${n > 1 ? "bestätigen" : "bestätigt"} …`,
  agree: "Stimmt",
  disagree: "Stimmt nicht",
  withdraw: "Zurückziehen",
  rejectAfter: "Doch nicht",
  forceAward: (n) => `Trotzdem vergeben (${n} ${n > 1 ? "fehlen" : "fehlt"})`,
  // Schritt 2: Hand-Ende; ids = Gewinner, name(id) = Name oder null für „du“
  won: (names, amt) => {
    const [first, ...rest] = names;
    const list = [first ?? "Du", ...rest.map((n) => n ?? "du")];
    const who = list.length > 1 ? `${list.slice(0, -1).join(", ")} und ${list[list.length - 1]}` : list[0];
    if (list.length > 1) return `${who} teilen ${num(amt)}`;
    return first ? `${who} gewinnt ${num(amt)}` : `Du gewinnst ${num(amt)}`;
  },
  potLine: (label, line) => `${label === "main" ? "Main Pot" : label === 1 ? "Side Pot" : `Side Pot ${label}`}: ${line}.`,
  allFolded: "Alle anderen haben gefoldet.",
  back: (amt, name) => `${num(amt)} ${amt === 1 ? "geht" : "gehen"} zurück an ${name ?? "dich"}.`,
  nextDeal: (name) => (name ? `Als Nächstes gibt ${name} die Karten.` : "Als Nächstes gibst du die Karten."),
  inPot: "Im Pot waren",
  plus: (amt) => `+${num(amt)}`,
  ready: "Bereit",
  readyDone: "Du bist bereit",
  readyUndo: "Nochmal tippen = doch nicht",
  waitingFor: (n) => `Noch ${n} nicht bereit.`,
  tagReady: "Bereit",
  tagOut: "Raus",
  tagPause: "Pause",
  rebuyMe: "Rebuy …",
  rebuyTitle: "Rebuy",
  cancel: "Abbrechen",
  buyNow: "Einkaufen",
  rebuyFor: (label) => `Rebuy (${label})`,
  resume: "Fortsetzen",
  endEvening: "Abend beenden",
  forceStart: "Trotzdem starten",
  drinks: (name) => (name ? `Getränkerunde holt ${name}.` : "Getränkerunde holst du."),
  blindsUp: (s, b) => `Nächste Hand: Blinds ${num(s)}/${num(b)}.`,
  needChips: "Nur noch einer hat Chips: Rebuy oder Abend beenden.",
  needActive: "Mindestens 2 müssen mitspielen: Pause aufheben.",
  menuOpen: "Menü",
  menuTitle: "Menü",
  menu: { ranking: "Stand", players: "Spieler", settings: "Einstellungen", hands: "Karten-Info" },
  backToTable: "Zurück zum Tisch",
};

// Spielspaß (spielspass/konzept.md): Ton-Einstellung pro Gerät
export const fun = {
  sound: { me: "nur ich", table: "ganzer Tisch", off: "aus" },
  soundItem: (mode) => `Ton: ${mode}`,
  soundLabel: (mode) => `Ton: ${mode}. Tippen zum Umschalten`,
  // Schritt 2: große Momente (nur „Laut“)
  allInA: "ALL-",
  allInB: "IN",
  allInBy: (name, amt) => `${name ?? "Du"} setzt ${num(amt)}`,
  huge: "Riesenpot",
  yours: "gehören dir",
  allOut: "Alle raus, alles deins",
  streak: (n) => `${n} Siege in Folge`,
  streakShort: (n) => `${n} in Folge`,
  skip: "Tippen zum Überspringen",
};

// Neues Menü (menue/konzept.md), nur bei ?ui=3
export const menue = {
  offline: "Keine Verbindung. Wir versuchen es.",
  back: "Zurück",
  close: "Schließen",
  done: "Fertig",
  mainMenu: "Hauptmenü",
  tabs: { play: "Spielen", evenings: "Abende", group: "Runde", me: "Ich" },
  openCase: "Koffer öffnen",
  colorTaken: (color, name) => `${color}, hat ${name}`,
  // Erster Start (Bild 01)
  askName: "Wie heißt du am Tisch?",
  yourColorAlways: "Deine Farbe an jedem Tisch",
  letsGo: "Los geht’s",
  noAccount: "Kein Konto, keine E-Mail.",
  // Spielen (Bilder 02, 18)
  caseOpen: "Koffer auf",
  caseOpenSub: "Chips, Blinds und Pot sind schon drin.",
  openTable: "Tisch aufmachen",
  joinCode: "Mit Code dazu",
  onePhone: "Ein Handy für alle",
  backToTable: "Zurück an den Tisch",
  running: "Dein Tisch läuft",
  runningSub: (hand, chips) => `Hand ${hand}, du hast ${num(chips)} Chips.`,
  waitingSub: (code) => `Tisch ${code}, noch nicht gestartet.`,
  checking: "Einen Moment …",
  notConfigured: "Online-Tische sind auf diesem Gerät nicht eingerichtet.",
  // Abende und Runde ohne Daten (Bild 19)
  evenings: "Abende",
  group: "Runde",
  noEvening: "Noch kein Abend",
  noEveningSub: "Nach eurem ersten Abend siehst du hier, wer gewonnen hat und wer noch zahlt.",
  noGroupSub: "Nach eurem ersten Abend siehst du hier, mit wem du am häufigsten spielst.",
  // Ich
  yourName: "Dein Name",
};
