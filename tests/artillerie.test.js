/* Artillerie — règles, physique et IA, vérifiées en jouant des parties complètes.
 * Lancer : node tests/artillerie.test.js
 *
 * Deux parties dans ce fichier :
 *   1. des parties complètes en 3 manches gagnantes, le siège humain jouant au
 *      hasard par les gestionnaires (rouler, changer d'arme, glisser, crans,
 *      Feu), sous invariants : chaque tir est joué par qui doit le jouer, avec
 *      une arme qui reste ; ce qu'il coûte à chacun (explosions et chute) et le
 *      terrain qu'il laisse sont exactement ceux que prédit la simulation avant
 *      le tir ; chaque explosion blesse selon un barème indépendant et ne fait
 *      que creuser, autour d'elle ; rouler dépense le carburant au mètre près,
 *      sans pente trop raide ; la main alterne, le premier tireur aussi d'une
 *      manche à l'autre ; le vent reste dans ±10 et dérive de 2 au plus ; une
 *      manche finit au premier char détruit, la partie à 3 manches ;
 *   2. des cas ciblés, l'ordinateur neutralisé, terrains posés à la main.
 */
"use strict";

const { loadArtillerie, checker, globalClashes } = require("./harness");

const { g, S, byId, tick } = loadArtillerie();
const { ok, okOnce, report } = checker();
const ctx = g("globalThis");
const C = (name) => g(name);
const [W, FLOOR, STEP, FUEL, MAX_SLOPE, TANK_R, EDGE, WIND_MAX, SHOT_CAP] =
  ["W", "FLOOR", "STEP", "FUEL", "MAX_SLOPE", "TANK_R", "EDGE", "WIND_MAX", "SHOT_CAP"].map(C);

/* ------------------------------------------------------ Barème indépendant */
/* Écrit sans rien reprendre de la page : dégâts pleins au contact du char
   (rayon 15, centre 10 au-dessus du sol), linéaires jusqu'au bord ; chute
   gratuite jusqu'à 6, puis 0,4 par mètre. */
function refBlast(b, x, y) {
  const d = Math.sqrt((b.x - x) ** 2 + (b.y - y - 10) ** 2) - 15;
  return d <= 0 ? b.max : d >= b.radius ? 0 : Math.round(b.max * (1 - d / b.radius));
}
const refFall = (f) => (f > 6 ? Math.round((f - 6) * 0.4) : 0);
const at = (gr, x) => { const i = Math.floor(x); return i >= W ? gr[W] : gr[i] + (gr[i + 1] - gr[i]) * (x - i); };

/* --------------------------------------------------------- Instrumentation */
const illegal = [];
const bad = (what) => { illegal.push(what); };
const cov = { games: 0, rounds: 0, nul: 0, shots: 0, hits: 0, selfHits: 0, falls: 0, lost: 0, gros: 0, grappe: 0,
              humanDrives: 0, aiDrives: 0, humanWins: 0, maxShots: 0, maxDrift: 0, refused: 0, drags: 0 };

/* Chaque explosion : ses dégâts au barème indépendant, et un cratère qui ne
   fait que creuser, dans son rayon, jamais sous la roche. */
const _applyBlast = ctx.applyBlast;
ctx.applyBlast = function (b) {
  const hp = S.players.map((p) => p.hp), gr = Float32Array.from(S.ground);
  const want = S.players.map((p) => refBlast(b, p.x, p.y));
  _applyBlast(b);
  S.players.forEach((p, i) => { if (hp[i] - p.hp !== want[i]) bad({ blastDmg: i, got: hp[i] - p.hp, want: want[i] }); });
  for (let x = 0; x <= W; x++) {
    const h = S.ground[x];
    if (h > gr[x] + 1e-9) bad({ raised: x });
    if (h < FLOOR - 1e-9) bad({ underFloor: x, h });
    if (h !== gr[x] && Math.abs(x - b.x) > b.crater + 1) bad({ dugFar: x, b: b.x, r: b.crater });
  }
};

/* Chaque tir : légal à l'instant où il part ; ce qu'il coûte à chacun et le
   terrain qu'il laisse sont ceux que la simulation prédit avant. */
let pending = null;
const _fire = ctx.fire;
ctx.fire = function (seat) {
  const p = S.players[seat];
  const legal = S.current === seat && (S.phase === "aim" || S.phase === "ai") && (p.weapon === "obus" || p.arms[p.weapon] > 0);
  if (!legal) { cov.refused++; return _fire(seat); }
  if (S.players.some((q) => Math.abs(q.y - at(S.ground, q.x)) > 1e-4)) bad({ notOnGround: S.players.map((q) => [q.x, q.y]) });
  const sim = g("simulate")(seat, p.angle, p.power, p.weapon, S.wind);
  const o = g("outcome")(sim);
  pending = { seat, taken: o.dmg.map((d, i) => d + o.fall[i]), ground: o.ground, arms: { ...p.arms }, weapon: p.weapon,
              shots: p.shots, wind: S.wind, hp: S.players.map((q) => q.hp), blasts: sim.blasts.length };
  return _fire(seat);
};

const _recordShot = ctx.recordShot;
ctx.recordShot = function (h) {
  const t = pending, p = S.players[h.seat];
  pending = null;
  if (!t || t.seat !== h.seat) { bad({ unexpectedShot: h.seat }); return _recordShot(h); }
  if (h.taken.join() !== t.taken.join()) bad({ predicted: t.taken, got: h.taken });
  if (S.players.some((q, i) => q.hp !== t.hp[i] - h.taken[i])) bad({ hpShot: S.players.map((q) => q.hp), was: t.hp, taken: h.taken });
  let diff = 0;
  for (let x = 0; x <= W; x++) if (Math.abs(S.ground[x] - t.ground[x]) > 1e-4) diff++;
  if (diff) bad({ groundDiffers: diff });
  for (const w of ["gros", "grappe"]) if (p.arms[w] !== t.arms[w] - (t.weapon === w ? 1 : 0)) bad({ arms: w, now: p.arms[w], was: t.arms[w] });
  if (p.shots !== t.shots + 1 || h.wind !== t.wind || h.weapon !== t.weapon) bad({ shotCount: p.shots, was: t.shots });
  cov.shots++;
  if (h.taken[1 - h.seat]) cov.hits++;
  if (h.taken[h.seat]) cov.selfHits++;
  if (h.fall.some((f) => f > 0)) cov.falls++;
  if (h.land === null) cov.lost++;
  if (h.weapon === "gros") cov.gros++;
  if (h.weapon === "grappe") cov.grappe++;
  return _recordShot(h);
};

/* Rouler : d'un appui au plus STEP mètres, autant de carburant, aucune marche
   plus raide que MAX_SLOPE, ni trop près du bord ou de l'autre char ; le char
   finit posé sur le sol. */
const _drive = ctx.drive;
ctx.drive = async function (seat, dir) {
  const p = S.players[seat], q = S.players[1 - seat], x0 = p.x, fuel = p.fuel, gr = Float32Array.from(S.ground);
  const legal = S.current === seat && (S.phase === "aim" || S.phase === "ai") && Math.abs(dir) === 1;
  const r = await _drive(seat, dir);
  if (!r) return r;
  if (!legal) bad({ driveIllegal: seat, phase: S.phase });
  const d = Math.abs(p.x - x0);
  if (Math.sign(p.x - x0) !== dir || d > STEP || fuel - p.fuel !== d || p.fuel < 0) bad({ drive: [x0, p.x], fuel: [fuel, p.fuel] });
  for (let x = x0; x !== p.x; x += dir) if (Math.abs(gr[x + dir] - gr[x]) > MAX_SLOPE) bad({ steep: x });
  if (p.x < EDGE || p.x > W - EDGE || Math.abs(p.x - q.x) < 2 * TANK_R + 10) bad({ driveWhere: p.x, other: q.x });
  if (Math.abs(p.y - at(S.ground, p.x)) > 1e-4) bad({ driveY: p.y });
  if (p.ai) cov.aiDrives++; else cov.humanDrives++;
  return r;
};

/* Les tours : le premier tireur alterne d'une manche à l'autre, puis la main
   alterne à chaque tir ; deux chars en vie ; le vent dans ±10, qui dérive de 2
   au plus d'un tir au suivant. */
let lastTurn = null;
const _beginTurn = ctx.beginTurn;
ctx.beginTurn = function () {
  if (S.phase !== "over") {
    const fresh = !lastTurn || lastTurn.epoch !== S.epoch;
    if (fresh && S.current !== (S.round - 1) % 2) bad({ starter: S.current, round: S.round });
    if (!fresh && S.current === lastTurn.seat) bad({ sameSeatTwice: S.current });
    if (!fresh) {
      const d = Math.abs(S.wind - lastTurn.wind);
      if (d > 2) bad({ drift: d });
      cov.maxDrift = Math.max(cov.maxDrift, d);
    }
    if (Math.abs(S.wind) > WIND_MAX || !Number.isInteger(S.wind)) bad({ wind: S.wind });
    if (S.players.some((p) => p.hp <= 0)) bad({ deadPlays: S.players.map((p) => p.hp) });
    lastTurn = { epoch: S.epoch, seat: S.current, wind: S.wind };
  }
  return _beginTurn();
};

/* La fin d'une manche : nulle si et seulement si les deux chars sont détruits
   (ou le garde-fou), sinon gagnée par le survivant, une manche de plus. */
const _endRound = ctx.endRound;
ctx.endRound = function (winner, why) {
  const dead = S.players.map((p) => p.hp <= 0), wins = S.players.map((p) => p.wins);
  if (why !== "cap") {
    const want = dead[0] && dead[1] ? -1 : dead[0] ? 1 : dead[1] ? 0 : null;
    if (want === null || winner !== want) bad({ endRound: winner, dead });
  } else if (S.shots < SHOT_CAP) bad({ capEarly: S.shots });
  const r = _endRound(winner, why);
  S.players.forEach((p, i) => { if (p.wins !== wins[i] + (i === winner ? 1 : 0)) bad({ wins: i }); });
  cov.rounds++;
  if (winner < 0) cov.nul++;
  if (why !== "cap") cov.maxShots = Math.max(cov.maxShots, S.shots + 1);
  return r;
};

/* Les politiques ne font que décider : pendant chaque appel, la partie ne
   bouge pas, aucun hasard n'est tiré (Math.random), et aucune ne lit l'œil de
   l'ordinateur (p.err) — sa propre erreur de jugement, que seul le moteur
   applique. Il n'y a rien d'autre de caché. */
let impure = 0, errReads = 0, counting = false, draws = 0;
const vmMath = g("Math");
const _random = vmMath.random;
vmMath.random = function () { if (counting) draws++; return _random(); };
const snapshot = () => {
  let sum = 0;
  for (let x = 0; x <= W; x++) sum += S.ground[x] * (x + 1);
  return JSON.stringify({ sum, wind: S.wind, ph: S.phase, cur: S.current, h: S.history.length,
    pl: S.players.map((p) => [p.x, p.y, p.hp, p.fuel, p.arms, p.angle, p.power, p.weapon, p.shots, p.since]) });
};
const _policyOf = ctx.policyOf;
ctx.policyOf = function (p) {
  const pol = _policyOf(p);
  const pure = (fn) => (...args) => {
    const before = snapshot(), saved = S.players.map((q) => q.err);
    S.players.forEach((q) => { q.err = new Proxy(q.err, { get(t, k) { errReads++; return t[k]; } }); });
    counting = true; draws = 0;
    try { return fn(...args); }
    finally {
      counting = false;
      S.players.forEach((q, i) => { q.err = saved[i]; });
      if (draws || snapshot() !== before) impure++;
    }
  };
  return { eye: pol.eye, move: pure(pol.move), shot: pure(pol.shot) };
};

const myTurn = g("myTurn");
const [setAim, onAngleClick, onPowerClick, onWeaponClick, onDriveClick, onFireClick, onPointerDown, onPointerMove, onPointerUp, onKey] =
  ["setAim", "onAngleClick", "onPowerClick", "onWeaponClick", "onDriveClick", "onFireClick", "onPointerDown", "onPointerMove", "onPointerUp", "onKey"]
    .map((n) => ctx[n]);

/* ---------------------------------------------------- 1. Parties complètes */
/* Le siège humain roule parfois, change d'arme, vise au glisser, aux crans ou
   d'un coup, plutôt vers l'autre char, et tire. */
function humanAct() {
  const p = S.players[0], r = Math.random();
  if (r < 0.1 && p.fuel >= 1) { onDriveClick(Math.random() < 0.5 ? -1 : 1); return; }
  if (r < 0.25) onWeaponClick();
  const m = Math.random();
  if (m < 0.25) {
    const x = 100 + Math.random() * 200, y = 300;
    onPointerDown({ pointerId: 7, clientX: x, clientY: y });
    onPointerMove({ pointerId: 7, clientX: x + 30 + Math.random() * 120, clientY: y - 30 - Math.random() * 120 });
    onPointerUp({ pointerId: 7 });
    cov.drags++;
  } else if (m < 0.45) {
    for (let k = 0; k < 4; k++) { onAngleClick(Math.random() < 0.5 ? -1 : 1); onPowerClick(Math.random() < 0.5 ? -1 : 1); }
  } else {
    setAim(25 + Math.random() * 50, 45 + Math.random() * 55);
  }
  onFireClick();
}

/* Pendant le tour de l'ordinateur, les commandes ne font rien. */
function poke() {
  const p = S.players[0], x = p.x, shots = p.shots, angle = p.angle, w = p.weapon;
  onFireClick(); onDriveClick(1); onAngleClick(1); onWeaponClick();
  onKey({ key: " ", preventDefault() {} });
  ok(p.x === x && p.shots === shots && p.angle === angle && p.weapon === w, "hors de ton tour, rouler, viser, changer d'arme et tirer ne font rien");
}

async function playGame(level, dodge) {
  byId.get("btnStart").click();
  okOnce(S.players.length === 2 && S.players[1].ai && S.players[1].policy === "sharp" && !S.players[0].ai && S.players[1].name === "Nora",
         "l'écran de départ lance un duel : toi contre Nora, « sharp » (Redoutable)");
  okOnce(S.players.every((p) => p.hp === 100 && p.fuel === FUEL && p.arms.gros === 2 && p.arms.grappe === 1 && p.weapon === "obus"),
         "chaque char part avec 100 PV, 200 m de carburant, 2 gros obus et une grappe");
  okOnce(S.players[0].x >= 70 && S.players[0].x <= 260 && S.players[1].x >= 740 && S.players[1].x <= 930,
         "chaque char est placé dans son tiers du terrain");
  if (level !== "sharp") S.players[1].policy = level;
  const AI = g("AI"), save = AI.dodge;
  if (dodge) AI.dodge = dodge;
  let guard = 0, poked = 0;
  try {
    while (guard++ < 2000000) {
      await tick();
      if (S.phase === "over") {
        for (let i = 0; i < 3; i++) await tick();
        ok(!byId.get("scoreOverlay").hidden, "la feuille s'ouvre après la fin de la manche");
        if (byId.get("btnNext").dataset.over) { checkGame(); return; }
        byId.get("btnNext").click();
        continue;
      }
      if (myTurn()) humanAct();
      else if (S.phase === "ai" && poked < S.round) { poked = S.round; poke(); }
    }
    ok(false, "la partie se termine sans blocage (garde-fou atteint)");
  } finally { AI.dodge = save; }
}

function checkGame() {
  cov.games++;
  const champ = S.players.findIndex((p) => p.wins === 3);
  ok(champ >= 0 && S.players.every((p) => p.wins <= 3) && S.players[1 - champ].wins < 3, "la partie s'arrête au premier à 3 manches gagnées");
  if (champ === 0) cov.humanWins++;
  ok(byId.get("btnNext").dataset.over === "1" && byId.get("btnNext").textContent === "Rejouer" && byId.get("scoreTitle").textContent === "Fin de la partie",
     "la feuille de fin de partie propose de rejouer");
  const w = S.players[champ];
  ok(byId.get("scoreBody").innerHTML.includes(w.ai ? `<b>${w.name}</b> remporte la partie` : "<b>Tu remportes la partie</b>"), "la feuille nomme le vainqueur");
  ok(illegal.length === 0, `tirs, explosions, chutes, déplacements, tours et vent tous réguliers (${JSON.stringify(illegal[0] || "")})`);
  illegal.length = 0;
  ok(impure === 0, "aucune politique ne modifie la partie ni ne tire de hasard");
  ok(errReads === 0, "aucune politique ne lit l'œil de l'ordinateur (p.err)");
}

/* =============== 2. Cas ciblés — ordinateur neutralisé, terrain posé =============== */
async function targetedTests() {
  const _aiTurn = ctx.aiTurn;
  g("aiTurn = async function () {};");

  const clashes = globalClashes("artillerie.html");
  ok(clashes.length === 0, `aucun nom de premier niveau ne masque une propriété de window (${clashes.join(", ")})`);

  const P = (i) => S.players[i];
  const flat = (h = 100) => new Float32Array(W + 1).fill(h);
  /* Une manche posée : sol plat (ou donné), chars à xs, PV, vent, et le tour
     de `current`. */
  const pose = (st = {}) => {
    ctx.startGame();
    S.ground = st.ground || flat();
    const xs = st.xs || [200, 800];
    S.players.forEach((p, i) => {
      p.x = xs[i]; p.y = at(S.ground, xs[i]);
      p.hp = (st.hp || [100, 100])[i];
      if (st.fuel) p.fuel = st.fuel[i];
    });
    S.wind = st.wind || 0;
    S.logs = [];
    turnTo(st.current || 0);
  };
  /* Donne la main à `seat` hors du cours normal : le contrôle des tours
     (instrumentation) doit croire que l'autre vient de jouer. */
  const turnTo = (seat) => {
    S.phase = "idle";
    S.current = seat;
    lastTurn = { epoch: S.epoch, seat: 1 - seat, wind: S.wind };
    ctx.beginTurn();
  };
  const settle = async () => { for (let i = 0; i < 2000 && ["fly", "boom", "result", "move"].includes(S.phase); i++) await tick(); };
  const sim = (...a) => g("simulate")(...a);
  const outcome = (s) => g("outcome")(s);

  /* ------------------------------------------------------------ Physique */
  pose();
  const s1 = sim(0, 45, 60, "obus", 0), s2 = sim(0, 45, 60, "obus", 0);
  ok(JSON.stringify(s1.blasts) === JSON.stringify(s2.blasts) && s1.end === s2.end, "un tir se calcule toujours de la même façon (aucun hasard)");
  // Portée sur sol plat, sans vent, comparée à la parabole exacte.
  {
    const a = 45 * Math.PI / 180, v = 0.6 * C("VMAX"), x0 = 200 + Math.cos(a) * 20, y0 = 110 + Math.sin(a) * 20, g0 = C("G");
    const vy = v * Math.sin(a), t = (vy + Math.sqrt(vy * vy + 2 * g0 * (y0 - 100))) / g0;
    const want = x0 + v * Math.cos(a) * t, got = s1.flights[0].x;
    ok(Math.abs(got - want) < 4 && s1.flights[0].hit === -1, `sans vent, l'obus suit la parabole (chute à ${got.toFixed(1)}, ${want.toFixed(1)} attendus)`);
  }
  const landing = (wind) => sim(0, 45, 60, "obus", wind).flights[0].x;
  ok(landing(-6) < landing(0) && landing(0) < landing(6), "le vent pousse l'obus : il tombe plus loin vent arrière, plus court vent de face");
  // Droit en l'air, sans vent : il retombe sur le char qui a tiré.
  {
    const s = sim(0, 90, 40, "obus", 0), o = outcome(s);
    ok(s.flights[0].hit === 0 && o.dmg[0] === 30 && o.dmg[1] === 0, `un obus tiré à la verticale retombe sur son char : −30 pour lui (${o.dmg})`);
  }
  // Par un côté : perdu, sans explosion.
  {
    const s = sim(1, 15, 100, "obus", 10);
    ok(s.flights[0].hit === null && s.flights[0].x > W && !s.blasts.length, "un obus qui sort par un côté est perdu, sans explosion");
  }
  // Par le haut : il continue, et retombe.
  {
    const s = sim(0, 80, 100, "obus", 0), pts = s.flights[0].pts;
    let top = 0;
    for (let k = 1; k < pts.length; k += 2) top = Math.max(top, pts[k]);
    ok(top > C("VIEW_MIN") && s.flights[0].hit !== null, `un obus qui monte au-dessus de la vue (${top.toFixed(0)}) continue et retombe`);
  }
  // Le canon dans un mur : l'obus éclate au bout du canon.
  {
    const gr = flat();
    for (let x = 215; x <= 260; x++) gr[x] = 200;
    pose({ ground: gr });
    const s = sim(0, 0, 50, "obus", 0), o = outcome(s);
    ok(s.blasts.length === 1 && s.blasts[0].t === 0 && o.dmg[0] > 0, `le bout du canon dans la terre : l'obus éclate aussitôt, et blesse celui qui tire (−${o.dmg[0]})`);
  }
  // La grappe : cinq bombes, chacune son explosion.
  pose();
  {
    const s = sim(0, 60, 66, "grappe", 0);
    ok(s.flights.length === 6 && s.blasts.length === 5 && s.blasts.every((b) => b.max === 15 && b.crater === 20),
       "la grappe éclate en cinq bombes de 15 PV au plus, chacune son cratère");
    ok(s.blasts.every((b, i) => i === 0 || b.t >= s.blasts[i - 1].t), "les explosions arrivent dans l'ordre de leur heure");
  }

  /* ---------------------------------------------------- Cratères et chutes */
  const dig = g("dig"), blastDamage = g("blastDamage"), fallDamage = g("fallDamage");
  {
    const gr = flat();
    dig(gr, 500, 100, 30);
    ok(Math.abs(gr[500] - (100 - 0.55 * 30)) < 1e-4 && gr[470] === 100 && gr[530] === 100 && Math.abs(gr[490] - gr[510]) < 1e-4,
       `un cratère de rayon 30 sur sol plat : 16,5 de creux au centre, rien au bord, symétrique (${gr[500].toFixed(2)})`);
    let steep = 0;
    for (let x = 470; x < 530; x++) steep = Math.max(steep, Math.abs(gr[x + 1] - gr[x]));
    ok(steep <= MAX_SLOPE, `ses bords se montent en roulant : pente ${steep.toFixed(2)} au plus, ${MAX_SLOPE} permis`);
    const g2 = flat();
    dig(g2, 500, 60, 30);
    ok(Math.abs(g2[500] - (100 - 33)) < 1e-4, `une explosion sous la surface : la terre au-dessus s'effondre d'autant (${g2[500].toFixed(1)}, 67 attendus)`);
    const g3 = flat(10);
    dig(g3, 500, 10, 30);
    ok(g3[500] === FLOOR, "on ne creuse jamais sous la roche");
  }
  {
    const b = { x: 300, y: 100, radius: 44, max: 30 };
    ok(blastDamage(b, 300, 100) === 30 && blastDamage(b, 300 + 15 + 22, 90) === 15 && blastDamage(b, 400, 100) === 0
       && [0, 10, 25, 40, 59, 70].every((dx) => blastDamage(b, 300 + dx, 100) === refBlast(b, 300 + dx, 100)),
       "les dégâts : pleins au contact, la moitié à mi-rayon, rien au-delà — comme au barème indépendant");
    ok(fallDamage(6) === 0 && fallDamage(11) === 2 && fallDamage(46) === 16 && [0, 7, 20, 33.3, 80].every((f) => fallDamage(f) === refFall(f)),
       "les chutes : rien jusqu'à 6 m, puis 0,4 PV par mètre (2 pour 11 m, 16 pour 46 m)");
  }
  // Un char sur le bord d'un gros cratère tombe dedans et perd des PV.
  pose({ xs: [200, 800] });
  {
    const s = { blasts: [{ x: 800, y: 100, t: 0, crater: 56, radius: 72, max: 55 }] };
    const o = outcome(s), f = 100 - at(o.ground, 800);
    ok(o.fall[1] === refFall(f) && o.fall[1] > 0 && o.dmg[1] === 55, `sous un gros obus, le char tombe de ${f.toFixed(1)} m : −55 et −${o.fall[1]} de chute`);
  }

  /* --------------------------------------------------------------- Rouler */
  const reach = g("reach");
  pose({ xs: [200, 800] });
  ok(reach(0, 1) === STEP && reach(0, -1) === STEP, "un appui fait rouler de 25 m sur le plat");
  P(0).fuel = 10;
  ok(reach(0, 1) === 10, "pas plus loin que ce qui reste de carburant");
  {
    const gr = flat();
    for (let x = 211; x <= W; x++) gr[x] = 102;
    pose({ ground: gr, xs: [200, 800] });
    ok(reach(0, 1) === 10 && reach(0, -1) === STEP, "une marche plus raide que la pente permise arrête le char devant");
    pose({ xs: [EDGE + 5, 800] });
    ok(reach(0, -1) === 5, "un char ne roule pas plus près du bord que 20 m");
    pose({ xs: [500, 560] });
    ok(reach(0, 1) === 20, "ni plus près de l'autre char que 40 m");
  }
  pose();
  onDriveClick(1);
  ok(S.phase === "move" && !myTurn(), "pendant qu'il roule, le char ne fait rien d'autre");
  await settle();
  ok(P(0).x === 225 && P(0).fuel === FUEL - 25 && S.phase === "aim" && myTurn(), "« ▶ » : 25 m vers la droite, 25 m de carburant, et toujours ton tour");
  ok(byId.get("log").innerHTML.includes("Tu roules de 25 m vers la droite."), "le journal le dit");
  P(0).fuel = 0;
  onDriveClick(1);
  ok(S.phase === "aim" && P(0).x === 225, "sans carburant, on ne roule plus");
  // Rouler brouille la visée de l'ordinateur, et efface ses propres repères.
  {
    const _jitter = ctx.jitter;
    ctx.jitter = () => 1;
    pose();
    const AI = g("AI");
    P(1).err = { a: 0, p: 0 }; P(1).since = 3;
    onDriveClick(-1);
    await settle();
    ok(Math.abs(P(1).err.p - AI.eyePower * AI.moved) < 1e-12 && Math.abs(P(1).err.a - AI.eyeAngle * AI.moved) < 1e-12 && P(1).since === 1,
       "quand tu roules, la visée de l'ordinateur se brouille (AI.moved × l'erreur d'un premier tir)");
    S.current = 1; S.phase = "ai";
    P(1).err = { a: 0, p: 0 }; P(1).since = 3;
    await g("drive")(1, 1);
    ok(P(1).err.p === AI.eyePower && P(1).err.a === AI.eyeAngle && P(1).since === 0, "quand l'ordinateur roule, il perd ses repères : une erreur de premier tir");
    const e = P(1).err.p;
    g("learnEye")(1);
    ok(Math.abs(P(1).err.p - e * AI.learn) < 1e-12 && P(1).since === 1, "après chacun de ses tirs, son erreur se réduit (AI.learn)");
    ctx.jitter = _jitter;
  }

  /* ---------------------------------------------------- Viser et l'arme */
  pose();
  ok(P(0).angle === 45 && P(0).power === 60 && P(1).angle === 135, "chaque canon part à 45° vers l'autre, force 60");
  onAngleClick(1);
  ok(P(0).angle === 46, "« + » lève le canon d'un degré");
  setAim(135, 60);
  onAngleClick(1);
  ok(P(0).angle === 134 && byId.get("angVal").textContent === "46° ←", "tourné vers la gauche, « + » le lève aussi (134°, affiché 46° ←)");
  setAim(90, 60); onAngleClick(1);
  ok(P(0).angle === 90, "pas plus haut que la verticale");
  setAim(-20, 400);
  ok(P(0).angle === 0 && P(0).power === 100, "l'angle reste entre 0 et 180, la force entre 1 et 100");
  onPowerClick(1);
  ok(P(0).power === 100, "« + » sur la force s'arrête à 100");
  setAim(30, 1); onPowerClick(-1);
  ok(P(0).power === 1, "et « − » à 1");
  // Le glisser : sa direction, sa longueur.
  onPointerDown({ pointerId: 1, clientX: 100, clientY: 300 });
  onPointerMove({ pointerId: 1, clientX: 200, clientY: 200 });
  const full = Math.max(110, 0.42 * 400);
  ok(P(0).angle === 45 && P(0).power === Math.round(Math.hypot(100, 100) / full * 100),
     `glisser vers le haut à droite vise à 45°, la force selon la longueur (${P(0).power})`);
  onPointerMove({ pointerId: 1, clientX: 40, clientY: 330 });
  ok(P(0).angle === 180, "vers le bas à gauche, le canon reste à l'horizontale, à gauche");
  onPointerMove({ pointerId: 2, clientX: 300, clientY: 100 });
  ok(P(0).angle === 180, "un autre doigt ne change rien");
  onPointerUp({ pointerId: 1 });
  onPointerMove({ pointerId: 1, clientX: 300, clientY: 100 });
  ok(P(0).angle === 180, "doigt levé, plus rien ne bouge");
  setAim(45, 60);
  onPointerDown({ pointerId: 3, clientX: 100, clientY: 300 });
  onPointerMove({ pointerId: 3, clientX: 104, clientY: 296 });
  onPointerUp({ pointerId: 3 });
  ok(P(0).angle === 45 && P(0).power === 60, "un simple toucher ne vise pas");
  // Au clavier.
  const key = (k, shiftKey = false) => onKey({ key: k, shiftKey, preventDefault() {} });
  g("el")("rulesOverlay").hidden = true;           // l'attribut hidden du HTML, que le faux DOM ne lit pas
  key("ArrowUp"); key("ArrowLeft"); key("ArrowRight", true);
  ok(P(0).power === 61 && P(0).angle === 41, "au clavier : ↑ force +1, ← tourne le canon vers la gauche, Maj pour 5 crans");
  byId.get("rulesOverlay").hidden = false;
  key("ArrowUp");
  ok(P(0).power === 61, "règles ouvertes, le clavier ne vise pas");
  byId.get("rulesOverlay").hidden = true;
  // L'arme.
  onWeaponClick();
  ok(P(0).weapon === "gros", "le bouton d'arme passe au gros obus");
  onWeaponClick();
  ok(P(0).weapon === "grappe" && byId.get("btnArm").textContent === "Grappe ×1", "puis à la grappe");
  onWeaponClick();
  ok(P(0).weapon === "obus", "puis revient à l'obus");
  P(0).arms.gros = 0;
  onWeaponClick();
  ok(P(0).weapon === "grappe", "une arme épuisée est sautée");

  /* ------------------------------------------------------ Un tir entier */
  // Le tir exact qui touche l'ordinateur, au gros obus : la simulation le trouve.
  pose({ wind: 3 });
  {
    const angle = 50, power = g("aimPower")(0, angle);
    ok(power !== null, "la force qui pose l'obus sur l'autre char se trouve par la simulation");
    setAim(angle, 50);
    P(0).angle = angle; P(0).power = power; P(0).weapon = "gros";
    const o = outcome(sim(0, angle, power, "gros", 3));
    const wind = S.wind;
    onFireClick();
    ok(S.phase === "fly" && !myTurn(), "Feu ! L'obus part, et tu attends");
    onFireClick();
    await settle();
    ok(P(1).hp === 100 - o.dmg[1] - o.fall[1] && o.dmg[1] === 55, `touché au gros obus : −55, et la chute (${P(1).hp} PV)`);
    ok(P(0).arms.gros === 1 && P(0).shots === 1, "un gros obus en moins, un tir de plus — et un seul, malgré le second clic");
    ok(S.current === 1 && Math.abs(S.wind - wind) <= 2, "la main passe, et le vent a dérivé de 2 au plus");
    ok(S.history.length === 1 && S.history[0].taken[1] === 100 - P(1).hp, "le tir est dans l'histoire de la manche");
    ok(byId.get("log").innerHTML.includes("Tu tires un gros obus : Touché ! Nora perd"), `le journal le raconte (${byId.get("log").innerHTML})`);
  }
  // Raté : trop court, trop long.
  pose();
  {
    setAim(45, 30);
    onFireClick();
    await settle();
    const h = S.history[0];
    ok(h.land !== null && h.land < 800 && P(1).hp === 100, "un tir trop faible tombe avant le char");
    turnTo(0);
    ok(byId.get("status").innerHTML.startsWith("À toi. Ton dernier tir : trop court de "), `à ton tour, le statut rappelle ton dernier tir (${byId.get("status").innerHTML})`);
  }

  /* ------------------------------------------- Fin de manche, fin de partie */
  // Les deux chars détruits par le même tir : manche nulle, rejouée.
  pose({ xs: [480, 540], hp: [5, 5] });
  {
    P(0).weapon = "gros";
    setAim(0, 30);
    const round = S.round, starter = S.starter;
    onFireClick();
    await settle();
    ok(S.phase === "over" && S.winner === -1 && S.nul === "both" && P(0).wins === 0 && P(1).wins === 0,
       "un gros obus qui détruit les deux chars : manche nulle, personne ne marque");
    ok(byId.get("status").innerHTML.includes("manche nulle"), "le statut le dit");
    ok(byId.get("scoreOverlay").hidden, "la feuille attend la fin de la manche à l'écran");
    for (let i = 0; i < 3; i++) await tick();
    ok(!byId.get("scoreOverlay").hidden && byId.get("btnNext").textContent === "Rejouer la manche" && !byId.get("btnNext").dataset.over,
       "puis la feuille propose de rejouer la manche");
    byId.get("btnNext").click();
    ok(S.round === round + 1 && S.starter === 1 - starter && P(0).hp === 100 && P(1).hp === 100 && S.phase !== "over",
       "la manche rejouée : nouveau relief, PV remis à neuf, et c'est à l'autre de commencer");
  }
  // Une manche gagnée, puis la partie.
  pose({ xs: [480, 540], hp: [100, 5] });
  {
    P(0).wins = 2;
    P(0).weapon = "gros";
    setAim(0, 30);
    onFireClick();
    await settle();
    ok(S.winner === 0 && P(0).wins === 3, "le char adverse détruit : la manche est à toi");
    ok(byId.get("status").innerHTML.includes("tu remportes la partie"), `à 3 manches, la partie est gagnée (${byId.get("status").innerHTML})`);
    for (let i = 0; i < 3; i++) await tick();
    ok(byId.get("btnNext").dataset.over === "1" && byId.get("scoreTitle").textContent === "Fin de la partie", "la feuille de fin de partie s'ouvre");
    byId.get("btnNext").click();
    ok(P(0).wins === 0 && P(1).wins === 0 && S.round === 1, "« Rejouer » : une nouvelle partie, de zéro");
  }
  // Le garde-fou.
  pose();
  {
    S.shots = SHOT_CAP - 1;
    setAim(170, 100);
    onFireClick();
    await settle();
    ok(S.phase === "over" && S.nul === "cap", `au ${SHOT_CAP}e tir sans vainqueur, la manche est nulle`);
  }

  /* -------------------------------------------------------- L'ordinateur */
  // Sans erreur ni tremblement, son tir voulu touche — sur des reliefs au hasard.
  {
    const AI = g("AI"), save = { ...AI };
    let hits = 0, self = 0;
    const N = 30;
    for (let i = 0; i < N; i++) {
      ctx.startGame();
      S.wind = Math.round((_random() * 2 - 1) * 8);
      turnTo(1);
      const plan = g("decideShot")(1), o = outcome(sim(1, plan.angle, plan.power, plan.weapon, S.wind));
      if (o.dmg[0] + o.fall[0] > 0) hits++;
      if (o.dmg[1] > 0) self++;
    }
    Object.assign(AI, save);
    ok(hits >= N * 0.9, `le tir que l'ordinateur veut touche ton char ${hits} fois sur ${N} (relief et vent au hasard)`);
    ok(self === 0, "et ne le blesse jamais lui-même");
  }
  // La politique simple corrige sa force d'un tir au suivant.
  {
    pose({ current: 1 });
    P(1).policy = "simple";
    const first = g("decideShot")(1);
    S.history.push({ seat: 1, from: P(1).x, at: P(0).x, angle: first.angle, power: first.power, land: 400, beyond: false, near: 200, taken: [0, 0] });
    const second = g("decideShot")(1);
    ok(second.power > first.power && second.weapon === "obus", "la politique simple, tombée court, tire plus fort");
    S.history.push({ seat: 1, from: P(1).x, at: P(0).x, angle: second.angle, power: second.power, land: 230, beyond: false, near: 30, taken: [0, 0] });
    ok(g("decideShot")(1).weapon === "gros", "et passe au gros obus quand elle est tombée tout près");
    // Elle encadre : un tir court, un tir long, puis le milieu ; un encadrement serré sans toucher, elle lobe.
    const shot = (power, land) => ({ seat: 1, from: P(1).x, at: P(0).x, angle: 125, power, land, beyond: false, near: 100, taken: [0, 0] });
    S.history.length = 0;
    S.history.push(shot(50, 300), shot(60, 100));
    const mid = g("decideShot")(1);
    ok(mid.power === 55 && mid.angle === 125, `tombée court à 50, long à 60 : la politique simple tire à 55, sous 55° (${mid.power})`);
    S.history.push(shot(55, 260), shot(55.5, 150));
    ok(g("decideShot")(1).angle === 180 - 72, "encadrée à moins d'un cran sans toucher — une colline cache le char —, elle lobe à 72°");
  }
  // Un tour entier de l'ordinateur, étape par étape à l'écran.
  ctx.aiTurn = _aiTurn;
  {
    const _setTimeout = ctx.setTimeout, steps = [];
    pose({ current: 0 });
    ctx.setTimeout = (fn, ms) => {
      steps.push({ ms, phase: S.phase, status: byId.get("status").innerHTML, plan: S.plan && S.plan.kind });
      return _setTimeout(fn, 0);
    };
    turnTo(1);
    ok(S.busy && !myTurn(), "pendant le tour de l'ordinateur, tu attends");
    for (let i = 0; i < 4000 && S.current === 1 && S.phase !== "over"; i++) await tick();
    ctx.setTimeout = _setTimeout;
    const ms = steps.map((s) => s.ms);
    const [think, aim] = steps;
    ok(think.ms === C("THINK_MS") && think.status === "<b>Nora</b> réfléchit…", "il réfléchit d'abord, et le statut le dit");
    ok(aim.ms === C("AIM_MS") + C("SHOW_MS") && aim.plan === "aim" && aim.status.startsWith("<b>Nora</b> vise : "),
       `puis son canon pivote, et sa visée — angle, force, arme — reste affichée avant le tir (${aim.status})`);
    const fly = steps.slice(2).filter((s) => s.phase === "fly"), w = S.history.at(-1).weapon;
    ok(fly.length >= 1 && fly.every((s) => s.status === `<b>Nora</b> tire ${g("article")(w)}…`),
       `l'obus vole, le statut dit ce qu'il tire (${fly.map((s) => s.status)})`);
    ok(steps.some((s) => s.ms === C("BOOM_MS") && s.phase === "boom") && steps.at(-1).ms === C("RESULT_MS") && steps.at(-1).phase === "result",
       `l'explosion, puis le résultat, chacun le temps de le voir (${ms.join(" ")})`);
    ok(S.current === 0 && myTurn(), "puis c'est ton tour");
  }

  ok(illegal.length === 0, `cas ciblés : rien d'irrégulier (${JSON.stringify(illegal[0] || "")})`);
  ok(impure === 0 && errReads === 0, "cas ciblés : aucune politique ne modifie la partie ni ne lit son œil");
}

/* ------------------------------------------------------------------ Main */
(async () => {
  const t0 = Date.now();
  for (let i = 0; i < 10; i++) await playGame("sharp");
  for (let i = 0; i < 3; i++) await playGame("sharp", 400);    // l'ordinateur roule dès que ton tir tombe à moins de 400 m
  for (let i = 0; i < 3; i++) await playGame("simple");
  ok(cov.aiDrives > 0 && cov.humanDrives > 0, `les deux chars ont roulé (${cov.humanDrives} et ${cov.aiDrives} fois)`);
  ok(cov.gros > 0 && cov.grappe > 0 && cov.falls > 0, "gros obus, grappes et chutes ont tous servi");
  await targetedTests();
  console.log("Couverture :", JSON.stringify(cov), `(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  report("Artillerie");
})();
