/* Artillerie — banc d'essai des politiques d'adversaire.
 *
 *   node tests/artillerie-bench.js [n]          1 redoutable contre 1 tranquille, n parties
 *   node tests/artillerie-bench.js sweep [n]    compare des réglages de l'objet AI
 *   node tests/artillerie-bench.js face [n]     chaque réglage contre le livré, en duel
 *   node tests/artillerie-bench.js stall [n]    2 « redoutables » : durée des manches et des parties
 *   (sweep et face : un 4e argument « dodge 0,learn 0.65 » limite aux réglages nommés)
 *
 * Parties complètes en 3 manches gagnantes. Le siège 0 tire le premier à la
 * première manche, puis le premier tireur alterne : la politique mesurée prend
 * le siège 0 une partie sur deux. Le taux de victoire se lit avec la part de
 * manches gagnées, moins bruitée, et la précision : tirs avant de toucher, part
 * des tirs qui touchent, dégâts par tir.
 *
 * Une manche ne boucle pas : l'œil de l'ordinateur se corrige à chaque tir et
 * finit par toucher, la politique simple aussi (sa force converge). Elle peut
 * seulement durer : le garde-fou SHOT_CAP ne doit jamais être atteint.
 */
"use strict";

const { loadArtillerie } = require("./harness");

const { g, S, byId, tick } = loadArtillerie();
const ctx = g("globalThis");

/* Chaque tir, rangé par politique. */
let shots = [];
const _recordShot = ctx.recordShot;
ctx.recordShot = function (h) {
  shots.push({ ...h, policy: S.players[h.seat].policy, round: S.round, game: S.games });
  return _recordShot(h);
};

/* Le temps de décision de chaque tir de l'ordinateur. */
let slowest = 0;
const _decideShot = ctx.decideShot;
ctx.decideShot = function (seat) {
  const t = Date.now();
  const r = _decideShot(seat);
  slowest = Math.max(slowest, Date.now() - t);
  return r;
};

/* La durée d'une partie à l'écran, à l'allure de l'ordinateur : la somme de
   ses temporisations (le bac à sable les déclenche aussitôt). */
let clock = 0;
const _setTimeout = ctx.setTimeout;
ctx.setTimeout = (fn, ms) => { clock += ms || 0; return _setTimeout(fn, 0); };

/* Les deux places tenues par l'ordinateur. Si le siège 0 ouvre la première
   manche, son tour a commencé sans IA : on le relance. */
async function playGame(policies) {
  g("startGame")();
  const t0 = clock;
  // L'œil de la première manche a été tiré avant que les politiques soient posées : on le retire.
  S.players.forEach((p, i) => { p.ai = true; p.policy = policies[i]; g("resetEye")(p); });
  if (S.current === 0 && S.phase === "aim") g("aiTurn")();
  let guard = 0, rounds = [];
  while (guard++ < 4000000) {
    await tick();
    if (S.phase !== "over") continue;
    rounds.push({ winner: S.winner, nul: S.nul, shots: S.shots + 1 });
    for (let i = 0; i < 3; i++) await tick();
    if (byId.get("btnNext").dataset.over) {
      const champ = S.players.findIndex((p) => p.wins >= 3);
      return { policies, champ, wins: S.players.map((p) => p.wins), rounds, minutes: (clock - t0) / 60000 };
    }
    byId.get("btnNext").click();
  }
  return null;
}

/* Ce que les tirs disent de chaque politique : la part qui touche, les dégâts
   par tir, le rang du premier tir qui touche dans une manche, la part des
   manches touchées dès le premier tir, les blessures qu'on s'inflige. */
function precision(policy) {
  const mine = shots.filter((h) => h.policy === policy);
  const n = mine.length || 1;
  const hit = mine.filter((h) => h.taken[1 - h.seat] > 0).length;
  const dmg = mine.reduce((a, h) => a + h.taken[1 - h.seat], 0);
  const self = mine.reduce((a, h) => a + h.taken[h.seat], 0);
  const firsts = [];
  const byRound = new Map();
  for (const h of mine) {
    const k = `${h.game}/${h.round}/${h.seat}`;
    (byRound.get(k) || byRound.set(k, []).get(k)).push(h);
  }
  let firstShot = 0;
  for (const list of byRound.values()) {
    const i = list.findIndex((h) => h.taken[1 - h.seat] > 0);
    if (i >= 0) firsts.push(i + 1);
    if (i === 0) firstShot++;
  }
  const big = mine.filter((h) => h.weapon === "gros").length, cl = mine.filter((h) => h.weapon === "grappe").length;
  return {
    hit: 100 * hit / n, dmg: dmg / n, self: self / n,
    first: firsts.reduce((a, b) => a + b, 0) / (firsts.length || 1), firstShot: 100 * firstShot / (byRound.size || 1),
    big: big / (byRound.size || 1), cluster: cl / (byRound.size || 1),
  };
}
const precLine = (r) => `touche ${r.hit.toFixed(0).padStart(2)} % des tirs · ${r.dmg.toFixed(1)} PV par tir · 1er tir qui touche : n° ${r.first.toFixed(2)}`
  + ` (${r.firstShot.toFixed(0)} % dès le 1er) · se blesse ${r.self.toFixed(2)} PV par tir · gros ${r.big.toFixed(2)} grappe ${r.cluster.toFixed(2)} par manche`;

/* Tir par tir dans une manche (le 1er, le 2e… d'une même politique) : la part
   qui touche, les PV ôtés, la part au gros obus. C'est ce profil qu'on a promis
   à l'utilisateur : rarement au premier tir, puis elle corrige. */
function profile(policy) {
  const rows = [];
  const byRound = new Map();
  for (const h of shots.filter((x) => x.policy === policy)) {
    const k = `${h.game}/${h.round}/${h.seat}`;
    (byRound.get(k) || byRound.set(k, []).get(k)).push(h);
  }
  for (const list of byRound.values()) {
    list.forEach((h, i) => {
      const r = (rows[Math.min(i, 5)] ||= { n: 0, hit: 0, dmg: 0, gros: 0 });
      r.n++;
      r.hit += h.taken[1 - h.seat] > 0;
      r.dmg += h.taken[1 - h.seat];
      r.gros += h.weapon === "gros";
    });
  }
  return rows.map((r, i) => `${i < 5 ? `tir ${i + 1}` : "tirs 6+"} : touche ${(100 * r.hit / r.n).toFixed(0)} %, ${(r.dmg / r.n).toFixed(1)} PV, gros ${(100 * r.gros / r.n).toFixed(0)} %`)
    .join(" · ");
}

/* La politique mesurée au siège 0 une partie sur deux. */
async function duel(N, a = "sharp", b = "simple") {
  shots = [];
  const st = { games: 0, wins: 0, rounds: 0, roundWins: 0, nul: 0, shots: 0 };
  for (let i = 0; i < N; i++) {
    const seats = i % 2 ? [b, a] : [a, b];
    const r = await playGame(seats);
    if (!r) { console.log("partie bloquée"); continue; }
    st.games++;
    if (seats[r.champ] === a) st.wins++;
    for (const m of r.rounds) {
      st.rounds++;
      st.shots += m.shots;
      if (m.winner < 0) st.nul++;
      else if (seats[m.winner] === a) st.roundWins++;
    }
  }
  return { win: 100 * st.wins / st.games, roundWin: 100 * st.roundWins / (st.rounds - st.nul), perRound: st.shots / st.rounds,
           rounds: st.rounds / st.games, nul: st.nul, a: precision(a), b: precision(b) };
}

async function bench(N) {
  const r = await duel(N);
  console.log(`\n=== 1 redoutable contre 1 tranquille (${N} parties) ===`);
  console.log(`victoires ${r.win.toFixed(1)} % · manches gagnées ${r.roundWin.toFixed(1)} % · ${r.rounds.toFixed(2)} manches par partie`
    + ` · ${r.perRound.toFixed(1)} tirs par manche (les deux) · nulles ${r.nul}`);
  console.log(`redoutable : ${precLine(r.a)}`);
  console.log(`             ${profile("sharp")}`);
  console.log(`tranquille : ${precLine(r.b)}`);
  console.log(`décision la plus lente : ${slowest} ms`);
}

/* Deux redoutables : tirs par manche, la plus longue, les garde-fous atteints,
   et la durée d'une partie à l'écran. */
async function sharps(N) {
  shots = [];
  const per = [], minutes = [];
  let nul = 0, cap = 0, stuck = 0, rounds = 0;
  for (let i = 0; i < N; i++) {
    const r = await playGame(["sharp", "sharp"]);
    if (!r) { stuck++; continue; }
    for (const m of r.rounds) { per.push(m.shots); rounds++; if (m.winner < 0) nul++; if (m.nul === "cap") cap++; }
    minutes.push(r.minutes);
  }
  per.sort((a, b) => a - b);
  minutes.sort((a, b) => a - b);
  return { avg: per.reduce((a, b) => a + b, 0) / per.length, p90: per[Math.floor(per.length * 0.9)], max: per.at(-1), rounds: rounds / N,
           nul, cap, stuck, min: minutes.reduce((a, b) => a + b, 0) / minutes.length, minP90: minutes[Math.floor(minutes.length * 0.9)],
           prec: precision("sharp") };
}

const CONFIGS = [
  { name: "livré", set: {} },
  // L'œil et la main : la difficulté (le réglage le plus précis gagne, évidemment ; on lit la précision).
  { name: "eye 0.1", set: { eyePower: 0.1, eyeAngle: 1.5 } },
  { name: "eye 0.3", set: { eyePower: 0.3, eyeAngle: 4.5 } },
  { name: "learn 0.35", set: { learn: 0.35 } },
  { name: "learn 0.65", set: { learn: 0.65 } },
  { name: "hand 0.004", set: { handPower: 0.004, handAngle: 0.25 } },
  { name: "hand 0.015", set: { handPower: 0.015, handAngle: 1 } },
  // La stratégie : à juger en duel contre le livré (face).
  { name: "dodge 0", set: { dodge: 0 } },
  { name: "dodge 120", set: { dodge: 120 } },
  { name: "spend 8", set: { spendBig: 8, spendCluster: 6 } },
  { name: "spend 40", set: { spendBig: 40, spendCluster: 20 } },
  { name: "cluster 0", set: { spendCluster: 0 } },
  { name: "self 0.5", set: { self: 0.5 } },
  { name: "kill 0", set: { kill: 0 } },
];

/* Les réglages nommés en 4e argument (« dodge 60,learn 0.6 »), ou tous. */
const picked = (list) => (process.argv[4] ? list.filter((c) => process.argv[4].split(",").includes(c.name)) : list);

async function sweep(N) {
  const AI = g("AI"), base = { ...AI };
  console.log(`\n=== Réglage (${N} parties contre la politique simple, ${Math.ceil(N / 4)} entre deux redoutables) ===`);
  for (const cfg of picked(CONFIGS)) {
    Object.assign(AI, base, cfg.set);
    const r = await duel(N);
    const s = await sharps(Math.ceil(N / 4));
    console.log(`${cfg.name.padEnd(11)} victoires ${r.win.toFixed(1).padStart(5)} % · manches ${r.roundWin.toFixed(1)} % · ${precLine(r.a)}`);
    console.log(`${"".padEnd(11)} 2 redoutables : ${s.avg.toFixed(1)} tirs par manche (9 sur 10 sous ${s.p90}, ${s.max} au plus), ${s.min.toFixed(1)} min la partie, garde-fou ${s.cap}`);
  }
  Object.assign(AI, base);
}

/* Chaque réglage contre le livré, en duel, la variante au siège 0 une partie
   sur deux. La variante règle l'objet AI le temps de ses décisions, et de son
   œil (le moteur le tire avec l'objet AI du moment). */
async function face(N) {
  const AI = g("AI"), sharp = g("sharpPolicy"), POLICIES = g("POLICIES");
  console.log(`\n=== Contre le réglage livré, en duel (${N} parties par configuration) ===`);
  const _handOf = ctx.handOf, _learnEye = ctx.learnEye, _movedEye = ctx.movedEye, _resetEye = ctx.resetEye;
  const base = { ...AI };
  /* fn, jouée avec les réglages livrés plus `set` — chaque fonction de l'œil
     avec ceux du siège qu'elle concerne, même quand l'une appelle l'autre. */
  const run = (set, fn) => (...args) => {
    const save = { ...AI };
    Object.assign(AI, base, set);
    try { return fn(...args); } finally { Object.assign(AI, save); }
  };
  for (const cfg of picked(CONFIGS.slice(1))) {
    const mine = (seat) => S.players[seat] && S.players[seat].policy === "variant";
    const setOf = (yes) => (yes ? cfg.set : {});
    POLICIES.variant = { eye: true, move: run(cfg.set, sharp.move), shot: run(cfg.set, sharp.shot) };
    ctx.handOf = (p, plan) => run(setOf(p.policy === "variant"), _handOf)(p, plan);
    ctx.learnEye = (seat) => run(setOf(mine(seat)), _learnEye)(seat);
    ctx.movedEye = (seat) => run(setOf(mine(1 - seat)), _movedEye)(seat);     // le brouillage de l'autre ; la remise à zéro du sien passe par resetEye
    ctx.resetEye = (p) => run(setOf(p.policy === "variant"), _resetEye)(p);
    const r = await duel(N, "variant", "sharp");
    console.log(`${cfg.name.padEnd(11)} victoires ${r.win.toFixed(1).padStart(5)} % · manches ${r.roundWin.toFixed(1)} % · ${precLine(r.a)}`);
  }
  ctx.handOf = _handOf; ctx.learnEye = _learnEye; ctx.movedEye = _movedEye; ctx.resetEye = _resetEye;
  delete POLICIES.variant;
}

async function stall(N) {
  const s = await sharps(N);
  console.log(`\n=== 2 redoutables (${N} parties) ===`);
  console.log(`${s.avg.toFixed(2)} tirs par manche · 9 sur 10 sous ${s.p90} · la plus longue ${s.max} · ${s.rounds.toFixed(2)} manches par partie`
    + ` · nulles ${s.nul} · garde-fou atteint ${s.cap} · bloquées ${s.stuck}/${N}`);
  console.log(`à l'écran, à l'allure de l'ordinateur : ${s.min.toFixed(1)} min la partie en moyenne, 9 sur 10 sous ${s.minP90.toFixed(1)} min`);
  console.log(`redoutable : ${precLine(s.prec)}`);
  console.log(`             ${profile("sharp")}`);
  console.log(`décision la plus lente : ${slowest} ms`);
  if (s.stuck || s.cap) process.exitCode = 1;
}

(async () => {
  const mode = process.argv[2];
  const n = Number(process.argv[3] || 200);
  const t0 = Date.now();
  if (mode === "sweep") await sweep(n);
  else if (mode === "face") await face(n);
  else if (mode === "stall") await stall(n);
  else await bench(Number(process.argv[2] || 200));
  console.log(`\n(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
})();
