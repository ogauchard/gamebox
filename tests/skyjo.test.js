/* Skyjo — règles du jeu, vérifiées en jouant des parties complètes.
 * Lancer : node tests/skyjo.test.js
 *
 * Le siège humain est piloté par appels directs à onCardClick/onDrawClick/
 * onDiscardClick ; les adversaires jouent normalement, leurs temporisations
 * étant réduites à zéro par l'horloge du harnais.
 */
"use strict";

const { loadSkyjo, checker } = require("./harness");

const main = loadSkyjo();
const { g, S, byId, tick } = main;
const { ok, okOnce, report } = checker();

/* Instrumentation : ordre des tours et couverture des cas limites.
   Les déclarations `function` de premier niveau sont sur l'objet global du
   contexte, donc remplaçables d'ici. */
g(`
  globalThis._turns = []; globalThis._cols = 0; globalThis._reshuffle = 0;
  const _endTurn = endTurn;
  endTurn = function () {
    const before = S.current;
    _endTurn();
    globalThis._turns.push({ player: before, finisher: S.finisher });
  };
  const _drawCard = drawCard;
  drawCard = function () { if (S.draw.length === 0) globalThis._reshuffle++; return _drawCard(); };
  const _clearColumns = clearColumns;
  clearColumns = function (p) { const r = _clearColumns(p); if (r !== null) globalThis._cols++; return r; };
`);

const cov = { rounds: 0, columns: 0, doubles: 0, noDouble: 0, reshuffles: 0, picks: 0, hiddenPicks: 0 };

/* Avant de jouer une case, l'ordinateur la montre : entourée à l'écran, et
   retournée si c'est une carte cachée qu'il remplace — sans que sa valeur ait
   encore changé. Relevé à l'instant où elle est montrée. */
const ctx = g("globalThis");
const pickWrong = [];
const _showPick = ctx.showPick;
ctx.showPick = function (p, idx, replace, epoch) {
  const cell = p.grid[idx], wasUp = cell.up, v = cell.v, held = S.held;
  const r = _showPick(p, idx, replace, epoch);
  const shown = p._host.querySelectorAll(".card")[idx].classList.contains("picked");
  if (!shown || cell.v !== v || S.held !== held || cell.up !== (wasUp || replace)
      || !byId.get("status").innerHTML.includes(replace ? (wasUp ? `remplace son <b>${v}</b>` : `un <b>${v}</b>`) : "retourne une carte")) {
    pickWrong.push({ name: p.name, idx, replace, wasUp, shown, status: byId.get("status").innerHTML });
  }
  cov.picks++;
  if (replace && !wasUp) cov.hiddenPicks++;
  return r;
};

/* ------------------------------------------------------------ Invariants */
const refCount = new Map();
for (const v of g("buildDeck()")) refCount.set(v, (refCount.get(v) || 0) + 1);

/* Les 150 cartes sont conservées à tout instant. Attention : une carte retirée
   garde sa case (`removed`) *et* part à la défausse — la compter des deux côtés
   ferait un doublon. La carte en main n'est dans aucune pile. */
function checkConservation(where, S = main.S) {
  const c = new Map();
  const add = (v) => c.set(v, (c.get(v) || 0) + 1);
  for (const v of S.draw) add(v);
  for (const v of S.discard) add(v);
  if (S.held !== null) add(S.held);
  for (const p of S.players) for (const cell of p.grid) if (!cell.removed) add(cell.v);

  let total = 0;
  for (const [, n] of c) total += n;
  okOnce(total === 150, `150 cartes en jeu à tout instant (${where} : ${total})`);
  for (const [v, n] of refCount) {
    okOnce(c.get(v) === n, `multiset préservé pour la valeur ${v} (${where} : ${c.get(v)} au lieu de ${n})`);
  }
}

function checkNoPendingColumn(where) {
  for (const p of S.players) {
    for (let col = 0; col < 4; col++) {
      const cells = [col, col + 4, col + 8].map((i) => p.grid[i]);
      if (cells.every((x) => !x.removed && x.up) && cells[0].v === cells[1].v && cells[1].v === cells[2].v) {
        okOnce(false, `aucune colonne de 3 identiques ne subsiste (${where}, ${p.name}, colonne ${col})`);
      }
    }
  }
  okOnce(true, "aucune colonne de 3 valeurs identiques ne subsiste après un tour");
}

function checkRemovalsByThree() {
  for (const p of S.players) {
    for (let col = 0; col < 4; col++) {
      const n = [col, col + 4, col + 8].filter((i) => p.grid[i].removed).length;
      okOnce(n === 0 || n === 3, "les cartes ne sont retirées que par colonne entière");
    }
  }
}

/* ------------------------------------------------- Pilotage du siège humain */
const hiddenCells = g("hiddenCells");
const onCardClick = g("onCardClick");
const onDrawClick = g("onDrawClick");

/* Le joueur humain d'une page chargée : glouton, comme la politique simple.
   `fixed` : il retourne ses deux cartes de départ toujours aux mêmes places et
   ne tire rien au hasard — deux pages dans le même état jouent alors le même coup. */
function makeHuman({ g, S }, fixed = false) {
  const bestPlacement = g("bestPlacement");
  const bestFlip = g("bestFlip");
  const hiddenCells = g("hiddenCells");
  const onCardClick = g("onCardClick");
  const onDrawClick = g("onDrawClick");
  const onDiscardClick = g("onDiscardClick");
  return function act() {
    const me = S.players[0];
    if (S.phase === "setup") {
      const hid = hiddenCells(me);
      onCardClick(fixed ? hid[0] : hid[Math.floor(Math.random() * hid.length)]);
    } else if (S.phase === "source") {
      const top = S.discard[S.discard.length - 1];
      const gain = top === undefined ? -Infinity : bestPlacement(me, top).gain;
      gain >= 2 ? onDiscardClick() : onDrawClick();
    } else if (S.phase === "swap") {
      onCardClick(bestPlacement(me, S.held).idx);
    } else if (S.phase === "drawn") {
      const place = bestPlacement(me, S.held);
      if (place.gain > 0.5 || hiddenCells(me).length === 0) onCardClick(place.idx);
      else onDiscardClick();
    } else if (S.phase === "flip") {
      onCardClick(fixed ? hiddenCells(me)[0] : bestFlip(me));
    }
  };
}
const humanAct = makeHuman(main);

/* --------------------------------------------------------- Partie complète */
async function playGame(nPlayers) {
  if (nPlayers === 4) byId.get("btnStart").click();   // le chemin du joueur : toujours 4
  else g("startGame")(nPlayers);
  ok(S.players.slice(1).every((p) => p.ai && p.policy === "counting"),
     "les adversaires jouent tous la politique « counting » (Redoutable)");

  ok(S.players.length === nPlayers, `partie à ${nPlayers} joueurs`);
  ok(S.players.every((p) => p.grid.length === 12), "12 cartes par joueur");
  ok(S.discard.length === 1, "une carte retournée pour lancer la défausse");
  ok(S.players.slice(1).every((p) => p.grid.filter((c) => c.up).length === 2),
     "les adversaires retournent 2 cartes au départ");
  checkConservation("distribution");

  let guard = 0;
  while (guard++ < 200000) {
    await tick();

    if (S.phase === "over") {
      // La feuille s'ouvre après une pause (END_MS), le temps de voir les cartes se retourner.
      for (let i = 0; i < 3; i++) await tick();
      checkRound();
      if (byId.get("btnNext").dataset.over) return;
      byId.get("btnNext").click();
      continue;
    }
    if (S.busy || S.current !== 0) continue;   // un adversaire joue, ou révélation en cours

    /* Début d'un tour humain : état stable, tous les tours précédents appliqués.
       (Pendant la révélation d'une carte remplacée, une colonne peut sembler
       complète alors que la carte va justement être retirée.) */
    if (S.phase === "source") {
      checkNoPendingColumn("début de tour");
      checkRemovalsByThree();
      okOnce(S.held === null, "aucune carte en main au début d'un tour");
      okOnce(byId.get("held").hidden === true, "la pile « En main » est masquée entre deux tours");
    }
    humanAct();
    checkConservation("tour humain");
  }
  ok(false, "la partie se termine sans blocage (garde-fou atteint)");
}

/* --------------------------------------------------- Contrôle d'une manche */
function checkRound() {
  ok(S.finisher !== null, "une manche se termine toujours via un joueur ayant tout retourné");
  ok(S.players[S.finisher].grid.every((c) => c.up || c.removed),
     "le joueur qui termine a bien toutes ses cartes retournées");
  ok(S.players.every((p) => p.grid.every((c) => c.up || c.removed)),
     "toutes les cartes sont révélées au décompte");

  // Après le tour du finisseur, chaque autre joueur joue exactement une fois.
  const turns = g("globalThis._turns");
  const after = turns.slice(turns.findIndex((t) => t.finisher !== null) + 1).map((t) => t.player);
  const others = S.players.map((_, i) => i).filter((i) => i !== S.finisher);
  ok(after.length === others.length,
     `dernier tour : ${others.length} tours attendus, ${after.length} joués`);
  ok(new Set(after).size === after.length && after.every((p) => others.includes(p)),
     "chaque adversaire joue exactement un dernier tour");
  g("globalThis._turns = []");

  // Décompte recalculé indépendamment du jeu.
  const raw = S.players.map((p) => p.grid.reduce((n, c) => n + (c.removed ? 0 : c.v), 0));
  const lowestOther = Math.min(...raw.filter((_, i) => i !== S.finisher));
  const shouldDouble = raw[S.finisher] > 0 && raw[S.finisher] >= lowestOther;
  const expected = raw.slice();
  if (shouldDouble) expected[S.finisher] *= 2;

  S.players.forEach((p, i) => {
    ok(p.rounds[p.rounds.length - 1] === expected[i],
       `score de manche de ${p.name} : ${p.rounds[p.rounds.length - 1]} attendu ${expected[i]}`);
    ok(p.total === p.rounds.reduce((a, b) => a + b, 0), `cumul cohérent pour ${p.name}`);
  });

  cov.rounds++;
  shouldDouble ? cov.doubles++ : cov.noDouble++;

  const over = S.players.some((p) => p.total >= 100);
  ok(!!byId.get("btnNext").dataset.over === over, "la partie s'arrête exactement à 100 points ou plus");
}

/* ------------------ Temporisation de révélation et pile « En main » ------ */
async function revealTest() {
  byId.get("btnStart").click();
  while (S.phase === "setup") humanAct();
  while (S.current !== 0 || S.phase !== "source") await tick();

  onDrawClick();
  const held = S.held;
  ok(byId.get("held").hidden === false, "la pile « En main » apparaît quand je pioche");

  const me = S.players[0];
  const idx = hiddenCells(me)[0];
  const oldValue = me.grid[idx].v;
  const discardBefore = S.discard.length;
  onCardClick(idx);

  ok(S.busy === true, "révélation : le plateau est verrouillé pendant la pause");
  ok(me.grid[idx].up === true && me.grid[idx].v === oldValue,
     "révélation : la carte remplacée est montrée face visible avant la défausse");
  ok(S.held === held, "révélation : la carte en main est toujours en main pendant la pause");
  ok(S.discard.length === discardBefore, "révélation : rien n'est défaussé avant la fin de la pause");

  await tick();

  ok(me.grid[idx].v === held, "après la pause : la carte piochée a pris la place");
  ok(S.discard[S.discard.length - 1] === oldValue,
     "après la pause : l'ancienne carte est au sommet de la défausse");
  ok(S.held === null, "après la pause : plus rien en main");
  ok(byId.get("held").hidden === true, "après la pause : la pile « En main » est masquée");

  // Échange contre une carte déjà visible : pose synchrone, sans pause.
  while (S.current !== 0 || S.phase !== "source") await tick();
  onDrawClick();
  const upIdx = me.grid.findIndex((c) => c.up && !c.removed);
  const drawn = S.held;
  onCardClick(upIdx);
  ok(S.held === null && me.grid[upIdx].v === drawn,
     "échange contre une carte déjà visible : pose immédiate, sans pause");
}

/* ------------- Branches que le jeu aléatoire n'atteint pas ------------- */
function pad(sum) {                    // 12 cartes dont la somme vaut `sum`
  const cards = new Array(12).fill(0);
  let rest = sum, i = 0;
  while (rest !== 0 && i < 12) {
    const step = Math.max(-2, Math.min(12, rest));
    cards[i++] = step; rest -= step;
  }
  return cards;
}

function roundScoreFor(totals, finisher) {
  S.players.forEach((p, i) => {
    p.grid = pad(totals[i]).map((v) => ({ v, up: true, removed: false }));
    p.rounds = []; p.total = 0;
  });
  S.finisher = finisher;
  g("endRound")();
  return S.players.map((p) => p.rounds[0]);
}

function targetedTests() {
  // Les cas ci-dessous fournissent 3 totaux : le moteur reste générique, on y
  // assied une table de 3 sans passer par l'écran de départ (toujours 4).
  g("startGame")(3);

  // Remélange quand la pioche est vide.
  S.draw = [];
  S.discard = [7, 3, 9, 4, 11];      // 11 est la carte du dessus
  const v = g("drawCard")();
  ok(S.discard.length === 1 && S.discard[0] === 11,
     "remélange : la défausse ne conserve que sa carte du dessus");
  ok(S.draw.length === 3 && [7, 3, 9, 4].includes(v),
     "remélange : les autres cartes repartent dans la pioche");
  ok([...S.draw, v].sort().join() === [7, 3, 9, 4].sort().join(),
     "remélange : aucune carte perdue ni dupliquée");

  // Règle de doublement — le finisseur est le joueur 0.
  const cases = [
    { t: [5, 9, 12], exp: 5, why: "finisseur seul en tête : pas de doublement" },
    { t: [8, 8, 12], exp: 16, why: "égalité : doublement appliqué" },
    { t: [8, 3, 12], exp: 16, why: "finisseur battu : doublement appliqué" },
    { t: [0, -2, 5], exp: 0, why: "total nul : pas de doublement" },
    { t: [-3, -5, 4], exp: -3, why: "total négatif battu : pas de doublement" },
    { t: [-3, 4, 6], exp: -3, why: "total négatif en tête : pas de doublement" },
  ];
  for (const c of cases) {
    const got = roundScoreFor(c.t, 0);
    ok(got[0] === c.exp, `${c.why} (attendu ${c.exp}, obtenu ${got[0]})`);
    ok(got[1] === c.t[1] && got[2] === c.t[2], `${c.why} : les autres scores ne changent pas`);
  }
}

/* ------------------------------------------------- Mémoire de la partie */
/* La partie est gardée dans localStorage, que le harnais simule par un Map.
   Rouvrir la page dans le même navigateur, c'est charger un second contexte
   sur une copie de ce Map. */
const KEY = "gamebox.skyjo";
const snap = (S) => JSON.stringify({
  players: S.players.map((p) => [p.name, p.ai, p.grid, p.total, p.rounds]),
  draw: S.draw, discard: S.discard, current: S.current, phase: S.phase, held: S.held,
  heldFrom: S.heldFrom, finisher: S.finisher, roundTurns: S.roundTurns, round: S.round, logs: S.logs,
});
const saved = (c) => (c.store.has(KEY) ? JSON.parse(c.store.get(KEY)) : null);

function open(store = new Map()) {
  const c = loadSkyjo(store);
  // Le faux DOM ne lit pas l'attribut hidden du HTML.
  c.g('el("scoreOverlay").hidden = true; el("rulesOverlay").hidden = true;');
  return c;
}
const reopen = (c) => open(new Map(c.store));

const atSource = (c) => !c.S.busy && c.S.current === 0 && c.S.phase === "source";
const sheetShown = (c) => c.S.phase === "over" && !c.byId.get("scoreOverlay").hidden;
const settled = (c) => atSource(c) || sheetShown(c);

/* Joue la page c (l'humain par act, « Manche suivante » cliquée) jusqu'à stop(). */
async function playUntil(c, act, stop) {
  for (let guard = 0; guard < 200000; guard++) {
    if (stop()) return true;
    await tick();
    if (stop()) return true;
    if (c.S.phase === "over") {
      if (sheetShown(c) && !c.byId.get("btnNext").dataset.over) c.byId.get("btnNext").click();
    } else if (!c.S.busy && c.S.current === 0 && c.S.phase !== "ai") act();
  }
  return false;
}
/* Ton tour, puis les adversaires, jusqu'au tour suivant ou à la feuille de la manche. */
async function playTurn(c, act) {
  const turns = c.S.roundTurns, round = c.S.round;
  return playUntil(c, act, () => (c.S.roundTurns > turns || c.S.round !== round) && settled(c));
}
const settle = (c) => playUntil(c, () => {}, () => settled(c));

async function memoryTests() {
  // Rien de gardé : l'accueil ne propose que de commencer.
  const A = open(), actA = makeHuman(A, true);
  ok(A.byId.get("btnResume").hidden === true && A.byId.get("resumeInfo").hidden === true
     && A.byId.get("btnStart").textContent === "Commencer",
     "mémoire : sans partie gardée, l'accueil ne propose que « Commencer »");
  A.byId.get("btnStart").click();
  ok(saved(A) && saved(A).phase === "setup", "mémoire : la partie est gardée dès la donne");

  // Une carte de départ retournée sur deux.
  A.g("onCardClick")(A.g("hiddenCells")(A.S.players[0])[0]);
  let B = reopen(A), actB;
  ok(B.byId.get("btnResume").hidden === false && B.byId.get("btnStart").textContent === "Nouvelle partie"
     && B.byId.get("resumeInfo").hidden === false && B.byId.get("resumeInfo").innerHTML.includes("manche 1"),
     `mémoire : une partie gardée, l'accueil propose de la reprendre (${B.byId.get("resumeInfo").innerHTML})`);
  B.byId.get("btnResume").click();
  ok(snap(B.S) === snap(A.S) && B.byId.get("startOverlay").hidden === true,
     "mémoire : reprise pendant la mise en place, une carte déjà retournée");

  // Au début de ton tour, après quelques tours : même état, puis même suite.
  ok(await playUntil(A, actA, () => atSource(A) && A.S.roundTurns >= 6), "mémoire : la partie avance");
  const base = A.store.get(KEY);
  ok(saved(A).phase === "source" && saved(A).roundTurns === A.S.roundTurns,
     "mémoire : gardée au début de ton tour");
  B = reopen(A); actB = makeHuman(B, true);
  B.byId.get("btnResume").click();
  ok(snap(B.S) === snap(A.S), "mémoire : reprise au début de ton tour, à l'identique");
  ok(B.byId.get("status").innerHTML.includes("Pioche une carte"), "mémoire : le statut de l'étape reprise");
  checkConservation("reprise", B.S);
  await Promise.all([playTurn(A, actA), playTurn(B, actB)]);
  ok(snap(B.S) === snap(A.S),
     "mémoire : après la reprise, les adversaires jouent exactement comme dans la partie d'origine");

  // Au milieu de ton tour : la carte piochée (ou prise) reste en main.
  ok(await playUntil(A, actA, () => A.S.phase === "drawn" || A.S.phase === "swap"), "mémoire : une carte en main");
  ok(saved(A).phase === A.S.phase && saved(A).held === A.S.held && saved(A).draw.length === A.S.draw.length,
     "mémoire : la carte piochée est gardée aussitôt — recharger ne la fait pas repiocher");
  B = reopen(A); actB = makeHuman(B, true);
  B.byId.get("btnResume").click();
  ok(snap(B.S) === snap(A.S) && B.byId.get("held").hidden === false
     && B.byId.get("status").innerHTML.includes(`<b>${A.S.held}</b>`),
     "mémoire : reprise une carte en main, montrée sur la table et dans le statut");
  await Promise.all([playTurn(A, actA), playTurn(B, actB)]);
  ok(snap(B.S) === snap(A.S), "mémoire : la carte en main se joue de même après la reprise");

  // Au milieu du tour d'un adversaire : son tour recommence au début.
  ok(await playUntil(A, actA, () => A.S.phase === "ai" && A.S.held !== null), "mémoire : un adversaire a une carte en main");
  ok(saved(A).phase === "ai" && saved(A).held === null && saved(A).current === A.S.current,
     "mémoire : jamais gardée au milieu du tour d'un adversaire, seulement à son début");
  B = reopen(A);
  B.byId.get("btnResume").click();
  await Promise.all([settle(A), settle(B)]);
  ok(snap(B.S) === snap(A.S), "mémoire : repris, le tour de l'adversaire se rejoue à l'identique");

  // Entre deux manches : la reprise rouvre la feuille.
  ok(await playUntil(A, actA, () => sheetShown(A)), "mémoire : une manche se termine");
  ok(!A.byId.get("btnNext").dataset.over, "mémoire : la première feuille n'est pas celle de la fin de partie");
  ok(saved(A).phase === "over" && saved(A).players.every((p, i) => p.total === A.S.players[i].total),
     "mémoire : la manche comptée est gardée");
  B = reopen(A);
  ok(B.byId.get("resumeInfo").innerHTML.includes(`manche ${A.S.round} terminée`), "mémoire : l'accueil dit que la manche est finie");
  B.byId.get("btnResume").click();
  ok(sheetShown(B) && B.byId.get("scoreBody").innerHTML === A.byId.get("scoreBody").innerHTML
     && B.byId.get("scoreTitle").textContent === A.byId.get("scoreTitle").textContent
     && B.byId.get("btnNext").textContent === "Manche suivante",
     "mémoire : reprise entre deux manches, la même feuille de scores");
  B.byId.get("btnNext").click();
  ok(B.S.round === A.S.round + 1 && B.S.phase === "setup"
     && B.S.players.every((p, i) => p.total === A.S.players[i].total),
     "mémoire : « Manche suivante » après la reprise, les totaux suivent");
  checkConservation("manche suivante après reprise", B.S);

  // Une partie finie est oubliée ; « Rejouer » en garde une nouvelle.
  ok(await playUntil(A, actA, () => sheetShown(A) && A.byId.get("btnNext").dataset.over === "1"),
     "mémoire : la partie va jusqu'au bout");
  ok(!A.store.has(KEY), "mémoire : une partie finie est oubliée");
  B = reopen(A);
  ok(B.byId.get("btnResume").hidden === true && B.byId.get("btnStart").textContent === "Commencer",
     "mémoire : après une partie finie, l'accueil ne propose plus de reprise");
  A.byId.get("btnNext").click();
  ok(saved(A) && saved(A).phase === "setup" && saved(A).round === 1, "mémoire : « Rejouer » garde la nouvelle partie");

  // « Nouvelle partie » dans l'en-tête pendant le tour d'un adversaire, puis « Reprendre » :
  // le tour en vol s'arrête, la page reprend comme une page rouverte.
  const C = open(), actC = makeHuman(C, true);
  C.byId.get("btnStart").click();
  ok(await playUntil(C, actC, () => C.S.phase === "ai" && C.S.held !== null), "mémoire : un adversaire joue");
  C.byId.get("btnNew").click();
  ok(C.byId.get("startOverlay").hidden === false && C.byId.get("btnResume").hidden === false,
     "mémoire : « Nouvelle partie » en cours de jeu propose de reprendre");
  const D = reopen(C);
  D.byId.get("btnResume").click();
  C.byId.get("btnResume").click();
  await Promise.all([settle(C), settle(D)]);
  ok(snap(C.S) === snap(D.S) && C.byId.get("startOverlay").hidden === true,
     "mémoire : « Reprendre » sur la page ouverte arrête le tour en vol, sans coup joué deux fois");
  checkConservation("reprise sur la page ouverte", C.S);

  // Une nouvelle partie lancée pendant le tour d'un adversaire se joue (S.busy restait levé).
  ok(await playUntil(C, actC, () => C.S.phase === "ai" && C.S.held !== null), "mémoire : un adversaire rejoue");
  C.byId.get("btnNew").click();
  C.byId.get("btnStart").click();
  for (let i = 0; i < 10; i++) await tick();
  const hid = C.g("hiddenCells")(C.S.players[0]);
  C.g("onCardClick")(hid[0]);
  ok(C.S.busy === false && C.S.players[0].grid.filter((x) => x.up).length === 1,
     "nouvelle partie lancée pendant le tour d'un adversaire : tes cartes se retournent");

  // Une nouvelle partie lancée pendant la révélation de ta carte remplacée.
  ok(await playUntil(C, actC, () => atSource(C)), "mémoire : ton tour");
  C.g("onDrawClick")();
  C.g("onCardClick")(C.g("hiddenCells")(C.S.players[0])[0]);
  ok(C.S.busy === true, "révélation en cours");
  C.byId.get("btnNew").click();
  C.byId.get("btnStart").click();
  for (let i = 0; i < 10; i++) await tick();
  ok(C.S.phase === "setup" && C.S.discard.length === 1 && C.S.held === null,
     "nouvelle partie pendant une révélation : la carte de l'ancienne partie ne tombe pas dans la nouvelle");
  checkConservation("nouvelle partie pendant une révélation", C.S);

  // Sauvegardes abîmées : ignorées et effacées.
  const good = open(new Map([[KEY, base]]));
  ok(good.byId.get("btnResume").hidden === false, "mémoire : la sauvegarde de référence est valable");
  for (const [why, change] of [
    ["illisible", () => "{pas du json"],
    ["d'une autre version", (d) => ({ ...d, v: 99 })],
    ["à une carte manquante", (d) => { d.draw.pop(); return d; }],
    ["à une carte en trop", (d) => { d.draw.push(5); return d; }],
    ["à une étape inconnue", (d) => ({ ...d, phase: "bidon" })],
    ["sans la carte en main de son étape", (d) => ({ ...d, phase: "drawn", held: null })],
    ["à une grille incomplète", (d) => { d.players[2].grid.pop(); return d; }],
    ["d'une partie finie", (d) => { d.players[1].total = 100; return d; }],
  ]) {
    const out = change(JSON.parse(base));
    const P = open(new Map([[KEY, typeof out === "string" ? out : JSON.stringify(out)]]));
    ok(P.byId.get("btnResume").hidden === true && !P.store.has(KEY), `mémoire : une sauvegarde ${why} est ignorée et effacée`);
  }

  // Un navigateur qui refuse d'écrire : le jeu se joue sans mémoire.
  class Refusing extends Map { set() { throw new Error("QuotaExceededError"); } }
  const R = open(new Refusing()), actR = makeHuman(R, true);
  R.byId.get("btnStart").click();
  ok(await playUntil(R, actR, () => sheetShown(R) && R.byId.get("btnNext").dataset.over === "1"),
     "mémoire : un stockage refusé n'empêche pas de jouer une partie entière");
}

/* ------------------------------------------------------------------ Main */
(async () => {
  // Le jeu se joue toujours à 4 ; quelques parties à 2 et 3 gardent le moteur
  // générique honnête (le banc d'essai s'en sert pour ses duels).
  for (let i = 0; i < 10; i++) await playGame(4);
  for (const n of [2, 3]) await playGame(n);
  await revealTest();
  targetedTests();
  await memoryTests();
  ok(pickWrong.length === 0 && cov.picks > 0 && cov.hiddenPicks > 0,
     `l'ordinateur montre chaque case qu'il joue, et retourne d'abord la carte cachée qu'il remplace (${JSON.stringify(pickWrong[0] || "")})`);

  cov.columns = g("globalThis._cols");
  cov.reshuffles = g("globalThis._reshuffle");
  console.log("Couverture :", JSON.stringify(cov));
  report("Skyjo");
})();
