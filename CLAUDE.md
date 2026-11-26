# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Twelve **independent** games that share no game code. Each is one HTML file with its markup, CSS, and JS inline —
except that the eight card games, the two dice games and the Artillerie load one shared stylesheet, [cartes.css](cartes.css), for their
common layout (see *Shared layout* below). No build step, no dependencies, no package manager, no framework. Open any file directly
(`cmd //c start "" asteroids.html`); `file://` works, no server needed. UI strings are French.

- [asteroids.html](asteroids.html) — remake of the 1979 Atari arcade game, canvas + vector rendering.
- [skyjo.html](skyjo.html) — the Magilano card game, DOM/CSS rendering.
- [uno.html](uno.html) — the Mattel card game, DOM/CSS rendering; format and house rules toggled on the start screen.
- [cinq-rois.html](cinq-rois.html) — *Les Cinq Rois*, the French edition of Five Crowns (Set Enterprises), DOM/CSS
  rendering: 11 rounds of rummy with a wild rank that changes every round.
- [trou-du-cul.html](trou-du-cul.html) — the traditional climbing game (a.k.a. Président), rules from the French
  Wikipedia article plus fixed house rules (54 cards with wild jokers, a long game to 18 points, no options at all),
  DOM/CSS rendering.
- [turkish.html](turkish.html) — Turkish, a shedding game where you play *down* instead of up, with a tarot deck
  minus the trumps; rules from the « Le jeu de Turkish » blog and its author's answers, DOM/CSS rendering.
- [six-qui-prend.html](six-qui-prend.html) — *6 qui prend !* (Wolfgang Kramer's 6 nimmt!), official rules: everyone
  plays a card at once, the sixth card of a row takes it, game to 66 heads. DOM/CSS rendering.
- [rikiki.html](rikiki.html) — *Rikiki* (l'Ascenseur), the trick-taking game where you bid the exact number of tricks
  you'll take: 25 rounds from 1 card to 13 and back, the turned card gives trump, the dealer can't make the bids add
  up, the one-card rounds played on the forehead. Rules from the French Wikipedia article. DOM/CSS rendering.
- [solitaire.html](solitaire.html) — *Solitaire*, the Klondike patience, played **alone** — the only game without
  opponents: the talon drawn three at a time and turned over without limit, Undo, a hint that never looks at a hidden
  card, the cards going up by themselves at the end. DOM/CSS rendering.
- [cinq-mille.html](cinq-mille.html) — *5000*, the French dice game (a Farkle cousin): five dice, rules from the French
  Wikipedia article plus fixed house rules (scoring, three ballots back to zero, gains in hundreds, the next player
  may take over a banked turn), exactly 5000. DOM/CSS rendering, dice drawn in CSS.
- [killer.html](killer.html) — *Killer*, the French dice game of attacks and hit points: aim under 11 or over 24 with
  five dice for an attack, last survivor wins. Base rules from the French Wikipedia article, 25 HP for everyone.
  DOM/CSS rendering, dice drawn in CSS.
- [artillerie.html](artillerie.html) — *Artillerie*, a **duel** of two tanks on a hilly terrain that craters under the
  shells: angle, power, a wind that drifts after every shot, three weapons, a little fuel to move, 3 rounds to win.
  A genre rather than a game — house rules settled with the owner. Canvas terrain inside the shared layout.
- [cartes.css](cartes.css) — the card games' shared layout and components (both dice games, the Solitaire and the Artillerie use it too); each game keeps its
  tint, card faces and table contents inline.
- [tests/](tests/) — Node test harness, the only shared code. A new game means a new HTML file plus its own
  `tests/<game>.test.js`; keep the games' logic independent of each other. The **`nouveau-jeu` skill**
  ([.claude/skills/nouveau-jeu/](.claude/skills/nouveau-jeu/SKILL.md)) holds the full checklist for adding one.
- [index.html](index.html) — landing page linking the games, one card each with a small pure-CSS/SVG preview.
  A new game also needs its card here. The games don't link back to it.

**The card games (and the dice games) are deliberately simple to start**: always **4 players** (you and 3 computer opponents)
and **one AI level**, the strongest ("Redoutable") — the owner removed the player-count, level and Trou-du-cul length
choices. Only Uno (format, house rules) and Turkish (number of deals, which the owner asked to keep as a choice) have
options. The engines stayed generic: `newGame(n)` still seats 2–6, and `startGame(n = PLAYERS)` — what the
"Commencer" button calls — lets tests and benches seat other tables. The weaker policies Skyjo, Cinq Rois, Trou du
cul, Turkish, 6 qui prend, Rikiki, Solitaire, 5000 and Killer still contain are **benchmark baselines only**, never dealt to a player; Uno had no
bench, so its weak policy was deleted. **The Solitaire is the one exception to the four players**: a patience is
played alone (the owner chose that over four players racing on the same deal), so it has no opponents, no `PLAYERS`,
and its AI is the hint. **The Artillerie is the other**: a duel, you against one computer tank (the owner's choice,
« 1 contre 1 c'est bien »), `PLAYERS = 2`; its engine seats exactly two.

## Hosting

Published with **GitHub Pages** straight from `main`, repository root, no build and no Actions workflow:
`https://ogauchard.github.io/gamebox/`. Every push to `main` goes live within a minute or so, so `main` is
production. The empty [.nojekyll](.nojekyll) must stay: without it Pages runs Jekyll, which would render
`CLAUDE.md` into a page. Keep every link relative (`uno.html`, not `/uno.html`) — the site lives under
`/gamebox/`, not at the domain root. Pages serves everything with `Cache-Control: max-age=600`, so a page and the
`cartes.css` it links can be up to 10 minutes apart in a browser after a push: that is why the link carries a content
hash (`cartes.css?v=<hash>`), kept in step by `node tests/cartes.test.js --fix`.

## Verifying changes

```
node tests/run-all.js          # les treize suites (~10000 assertions, le total varie — cartes et dés sont tirés au hasard)
node tests/skyjo.test.js       # règles de Skyjo seules
node tests/uno.test.js         # règles d'Uno seules
node tests/cinq-rois.test.js   # règles et moteur de combinaisons des Cinq Rois seuls
node tests/trou-du-cul.test.js # règles du Trou du cul seules
node tests/turkish.test.js     # règles du Turkish seules
node tests/six-qui-prend.test.js # règles du 6 qui prend seules
node tests/rikiki.test.js      # règles du Rikiki seules
node tests/solitaire.test.js   # règles du Solitaire et de son indice seules
node tests/cinq-mille.test.js  # règles et barème du 5000 seuls
node tests/killer.test.js      # règles du Killer seules
node tests/artillerie.test.js  # règles, physique et IA de l'Artillerie seules
node tests/asteroids.test.js   # logique d'Asteroids seule
node tests/cartes.test.js      # gabarit commun : liens vers cartes.css, empreinte, teintes
node tests/cartes.test.js --fix  # après toute retouche de cartes.css : met l'empreinte à jour dans les 11 liens
```

No linter and no dependencies — the tests are plain Node, nothing to install. If `node` isn't on PATH (a shell opened
before Node was installed on this machine), call it by absolute path: `"/c/Program Files/nodejs/node.exe"`.

**Rendering.** Headless **Edge** works on this machine. Use the **`capture` skill**
([.claude/skills/capture/](.claude/skills/capture/SKILL.md)) rather than calling Edge by hand:

```
node .claude/skills/capture/scripts/capture.js skyjo.html --phone --eval 'aiTurn = async () => {}; el("btnStart").click();' --out <scratchpad>/x.png
```

It handles what used to bite here — `--headless=old`, Edge's ~492-px minimum window (`--phone` wraps the page in an
iframe so its `@media` queries are truthful), a throwaway profile — injects a posing script after the page's own,
and **exits 3 with a red banner on the image when the page throws**, which is what catches a script that `node:vm`
accepts and a browser refuses. Tested posing recipes (frozen AI, big hands, a real end of round) are in its
`references/poses.md`. What screenshots still can't judge is **touch behaviour and real-device feel** — say so rather
than implying a CSS change was fully verified.

`tests/harness.js` extracts each page's inline `<script>` and runs it in a `node:vm` context against stubs. Three
things to know before writing a new test:

- **`node:vm` has no `Window`, so it silently accepts names a browser rejects.** A top-level `const top = …`
  parses fine in the harness and makes the *entire* script fail to parse in a browser (`Identifier 'top' has
  already been declared` — `window.top` is non-configurable), leaving a dead page that no test can see. This
  really happened while writing Uno. `globalClashes(file)` in the harness checks a page's top-level names
  against the Window properties that behave this way; `uno.test.js` asserts it is empty. Do the same for any
  new game, and screenshot at least once — that is what caught it.

- Read state with `g("S")` / `g("game")` — a top-level `const` lives in the context's *lexical* scope, not on the
  sandbox object. Top-level `function` declarations *do* land on the context global, so they can be replaced from a
  test (that is how `endTurn`, `drawCard` and `clearColumns` get instrumented for coverage).
- The sandbox clock fires immediately, which collapses the AI's animation delays; a whole Skyjo game runs in
  milliseconds. Use `setImmediate`, not `setTimeout(fn, 0)` — Node clamps the latter to ~1 ms, which dominates
  everything (a 800-game benchmark took 335 s instead of 20 s).

Asteroids is driven by holding the `requestAnimationFrame` callback and replaying it with synthetic timestamps, and
by firing `keydown`/`keyup` at the captured listeners. Skyjo is driven through `onCardClick`/`onDrawClick`/
`onDiscardClick` for the human seat, opponents playing normally. Uno the same way through `onHandClick(uid)` and
friends — cards are addressed by `uid`, not by DOM node, because `render()` rebuilds the hand every time. Cinq Rois
likewise through `onDrawClick`/`onDiscardPileClick`/`onHandClick(uid)`; those handlers only act for seat 0, so a
targeted test that plays another seat calls `drawOne`/`takeDiscard` → `discardCard` → `afterDiscard` directly.
Trou du cul through `onCardClick(uid)` + `onPlayClick`/`onPassClick`/`onGiveClick`, same seat-0 restriction (other
seats: `doPlay`/`doPass`). Turkish through `onCardClick(zone, uid)` (`"hand"` or `"up"`) + `onPlayClick`,
`onDownClick(i)` for a face-down card and `onPickupClick` then a hand-card click to show (other seats: `doPlay`/
`doBlind`/`doPickup`). 6 qui prend through `onCardClick(uid)` (a second click on the same card, or `onPlayClick`,
plays it) and `onRowClick(r)` when your card is too low; other seats: fill `S.chosen`, then the last choice calls
`reveal()`. 5000 through `onRollClick` (« Lancer », then « Relancer ») and `onBankClick` — the scoring dice are
kept automatically, nothing to click on the dice — plus `onResumeClick` (« Reprendre ») at the start of a turn the
previous player banked; other seats: `doRoll(seat)`/`doBank(seat)`, or `keepDice()` then `throwDice()`, and
`takeOffer(seat)` before the first throw to take over. Dice come from `rollDie()`, a top-level function a targeted test replaces to impose the throws.
Killer through `onRollClick` (« Lancer les dés », then « Relancer » the dice not chosen), `onDieClick(uid)` to choose
the dice to keep, `onStopClick` and `onTargetClick(seat)` — the attack, the regeneration and a miss then play out
alone (`await` a few ticks); other seats: `doThrow`/`doKeep(seat, uids)`/`doStop`/`doAttack(seat, target)`, with
`rollDie()` replaced as for 5000. Rikiki through `onBidClick(k)` (a second click on the same number, or
`onAnnounceClick`, bids) and `onCardClick(uid)` (likewise a second click, or `onPlayClick`, plays); other seats:
`doBid`/`doPlay`; a one-card round plays itself (phase `"front"`, your card included). Solitaire through
`onCardClick(uid)` (one click sends the card and what lies on it to `bestTarget()`, a foundation card excepted),
`onDrop(src, dst)` — where a drag-and-drop ends — for any other place, `onStockClick`, `onUndoClick`, `onHintClick`; the computer plays through `chooseMove(name)` then `playMove(mv)`. A
position posed by hand needs a face-down card or a talon card, or its first move starts the auto-finish (that bit while
writing the suite). Artillerie through `setAim(angle, power)`, `onAngleClick(±1)`/`onPowerClick(±1)` (the − and +
buttons), `onPointerDown/Move/Up` (the drag that aims; fake events with `pointerId`, `clientX`, `clientY`), `onKey`,
`onWeaponClick`, `onDriveClick(±1)` (it rolls, `await` a few ticks) and `onFireClick` (the shot plays out alone);
other seats: `drive(seat, dir)`/`fire(seat)`, after setting `p.angle`, `p.power`, `p.weapon`. Its randomness goes
through `jitter()` (the computer's eye and hand), a top-level function a targeted test replaces, and
`simulate()`/`outcome()` predict any shot without touching the state. `loadDomGame(file)` in the harness loads any
of the eight card games, the two dice games and the Artillerie (a canvas: no 2D context there, nothing is drawn, the
game plays all the same). In the fake DOM an overlay's `hidden` attribute isn't read: set it in the test before
relying on it (the Artillerie's keyboard checks the three overlays). `loadDomGame(file, store)` takes an optional
`Map` standing in for `localStorage` (a fresh one by default, returned as `store`): loading a second context on a
copy of it is reopening the page in the same browser — that is how the Skyjo's saved game is tested.

`Math.random` is **not** seeded in the Asteroids harness, so any check that samples short-lived state at a single
instant is flaky — the saucer's ~1.15 s enemy bullets were the classic trap (`la soucoupe tire` failed ~18 % of runs
until hardened). Keep new Asteroids assertions robust to that: instrument the top-level function instead of sampling
(the saucer-fires check now wraps `ufoShoot` via the context eval handle), make the ship invulnerable so a stray
ship/saucer collision can't preempt what you're measuring, and note that an empty field respawns a wave only after a
2 s `waveTimer` — clearing asteroids for a single frame is safe, across many is not.

Invariants worth keeping in the Skyjo suite: the 150-card multiset is conserved across piles, grids **and**
`S.held`; removals only ever happen three-at-a-time; exactly `n-1` turns follow the finisher's. Random play never
reaches the draw-pile reshuffle or a non-positive finisher total — those are tested directly.

## Shared layout — cartes.css

The eight card games — Skyjo, Uno, Cinq Rois, Trou du cul, Turkish, 6 qui prend, Rikiki, Solitaire —, the two dice games, 5000 and
Killer, and the Artillerie look alike on
purpose, on desktop as on phones; Asteroids and the landing page stay independent.
[cartes.css](cartes.css) holds everything that used to be copied four times: base styles, header, buttons, opponent
panels (`.player`, `.fan`), status, log, actions, the player's area, overlays and sheets, and the phone and short-screen
rules. Each game links it **before** its own `<style>`, which keeps only what is the game's own: its tint, its card
faces, the contents of its table, its hand. The DOM is the same skeleton everywhere — `header`, then in `main`:
`#opponents`, `#table`, `#status`, `#log`, optional `#actions`, `#me` (`.name` + the hand or grid). The Solitaire,
played alone, has neither `#opponents` nor `#me`: the whole game is the table. The Artillerie's table is a canvas, its
`#opponents` a single panel.

- **One layout at every width**: opponents on top, the hand at the bottom, and `#table` in between as
  `flex: 1 1 0; container-type: size`, so it takes exactly the height left. Each game sizes its table cards in
  `cqh`/`cqw` in its own `<style>` (ratio and table contents differ), under an `@supports (width: 1cqh)` guard with a
  `vh` fallback — a custom property can't fail validation, so an unsupported unit would silently give the card no
  width. Nothing scrolls; `main`'s scroll is only a fallback once `#table` hits its `min-height`.
- **Tint**: every game defines `--bg`, `--panel`, `--line`, `--text`, `--dim`, `--bg-top` (top of the background
  gradient), `--btn`, `--btn-hover` in its `:root`; overlays derive their scrim from `--bg`. Don't name a shared token
  `--glow`: Uno already sets that one on its discard pile for the active-colour halo.
- **Your turn**: `render()` toggles `#me.active` (the same test as an opponent's `.active` ring) and "Toi" turns accent.
- **The log is two lines, bottom-aligned, one `<div>` per entry.** Games keep 3 entries; with `<br>`-joined text and
  overflow clipped at the top-left, it was the *newest* line that got cut on phones. `(max-height: 700px)` hides it at
  every width — iPhone SE, and a 768-px laptop screen once the browser bar is gone.
- **Phones** (`max-width: 560px`): the three opponents become a grid with one equal column each, overlays become
  bottom-anchored sheets.

After editing `cartes.css`, run `node tests/cartes.test.js --fix`: it stamps the new content hash into the eleven links,
and the suite fails until they match. Measure any sizing change with the `capture` skill's `fit.js` sweep (laptop
1366×650 to 1920×950, phones 375×667 to 412×915, small and big hands): all eleven games fit with no scroll at every one
of those sizes (Turkish's only exception: a 30-card hand on an iPhone SE scrolls a little). `fit.js` switches CSS
animations off before measuring: headless Edge doesn't advance them in virtual time, and a card frozen at the start of
its `pop` (24 px lower) reads as a false overflow. Landscape phones fall outside the 560 px query and get the desktop layout.

## Pacing — every step on screen

The owner found the computer's turns too quick to follow, first at Killer (its own *Pacing* paragraph), then asked
for the same review everywhere: a step the AI takes must never change two things in one frame, and what happens
without a card being laid must be **said in the status line** with a pause — the log is hidden under 700 px of
height. What each game shows:

- **Every game but Killer delays its score sheet**: the round is scored at once and `S.phase` turns `"over"` (the
  status says how it ended), but `showScores()` waits `END_MS` (2 s; Skyjo 2.4 s, so the hidden cards can be seen
  turning over — they count), guarded by `S.epoch` so a new game started meanwhile cancels it. Trou du cul keeps the
  last play on the table for it. **Tests and benches must wait a few ticks after `phase === "over"`** before reading
  `btnNext.dataset.over` (the harness clock fires the pause on the next tick) — a bench that clicked « Manche
  suivante » straight away would cancel the sheet and never see the game end.
- **Skyjo**: before the AI lays a card, `showPick()` rings the cell (`S.pick`, `PICK_MS`) and, if it is a hidden card
  being replaced, turns it over first (`REVEAL_MS`, as for you) — it used to change in place with no hint. A
  completed column is seen whole, ringed, before it fades (`.card.removed` is now a 1.4 s animation, played once since
  the class comes once). The AI's move is written to the status too (`say()`).
- **Uno**: `announce(text, seat, then)` (phase `"event"`, `EVENT_MS`, the player ringed `.hit`) for a skipped turn
  (« Passe : Nora passe son tour. » — not even logged before), cards drawn on a +2/+4, both steps of a +4 challenge
  (the challenge, then the verdict), and the 7-0 swaps. A joker's announced colour shows with the card.
- **Cinq Rois**: going out is announced (`OUT_MS`) before the last turns.
- **Trou du cul**: a trick closed by the top value stays bright `TRICK_MS` (`closeTrick()`); each exchange of the
  round start is announced `GIVE_MS`.
- **Turkish**: a face-down card that doesn't pass sits on the pile, ringed red, `BLIND_MS` (phase `"blind"`).
- **5000**: a throw reads 1 s, its 0.45 s animation included (it was 0.75 s); the kept dice already moved aside in
  their own step.
- **6 qui prend** was already paced (reveal, each card laid, a row taken in red); only the end changed.
- **Rikiki** was written paced: an AI bid shows `BID_MS` (« Nora annonce… », ringed) and a card `THINK_MS`; a full
  trick stays `TRICK_MS` with its winner ringed and named in the status before it is gathered; in a one-card round each
  card falls `FRONT_MS` apart, yours too.
- **Solitaire** has no computer turn. What moves by itself is the auto-finish, one card every `AUTO_MS`, announced in
  the status; the hint stays ringed and written in the status until your next action.
- **Artillerie** was written paced: the computer thinks `THINK_MS`, rolls one press at a time (`DRIVE_MS` a metre),
  then its barrel swings to its aim (`AIM_MS`) and the aim stays shown with the weapon (`SHOW_MS`, « Nora vise : 52° ←,
  force 71 · gros obus ») before it fires; every shot, yours too, flies at 1.5 × real time, each explosion lands at its
  hour, the tanks fall (`FALL_MS`), and the result stays `RESULT_MS`, the PV lost on the panel hit.

Some engine functions became asynchronous, so a targeted test awaits a few ticks after them: Turkish's failing
`doBlind`, Cinq Rois' `afterDiscard` on a going out, Trou du cul's closing `doPlay` and `nextGive`, Uno's
`takePending`, `doChallenge`, skips and swaps. Uno's `table()` bumps `S.epoch`: a +2 turned up at the opening would
otherwise end the hand-posed turn in mid-test.

## Architecture — asteroids.html

### Virtual world and scaling

All gameplay runs in a fixed **1200×900 world-unit space** (`WORLD_W`/`WORLD_H`, [asteroids.html:88](asteroids.html#L88));
nothing in the simulation knows about pixels. `resize()` letterboxes the canvas to the viewport and stores
`viewScale`, which `render()` applies via `ctx.setTransform` once per frame. Keep new gameplay code in world units.

### The toroidal playfield touches three places

Screen wrap is not handled in one spot. A new entity type needs all three:

1. `wrap()` ([asteroids.html:312](asteroids.html#L312)) — teleports positions across edges after integration.
2. `hits()` ([asteroids.html:318](asteroids.html#L318)) — collision test using the *shortest* distance across the wrap,
   not raw Euclidean distance. Never compare positions directly.
3. `drawWrapped()` ([asteroids.html:827](asteroids.html#L827)) — draws up to 4 copies of an entity near the borders so it
   straddles edges visually instead of popping.

### Input: edge-triggered keys expire each frame

`keys` holds held state; `edge` holds one-shot presses consumed via `consume(code)` ([asteroids.html:260](asteroids.html#L260)).
The main loop clears **all** edges at the end of every frame, so a `consume()` call that is gated behind a state
check (e.g. only while `playing` and the ship is alive) silently drops the press. That is deliberate: it stops a
queued hyperspace from firing at respawn and an `Enter` pressed mid-game from restarting instantly at game over.
Any new `consume()` call must run in the same frame the key goes down, or the input is lost.

Firing is the exception: it reads held state (`keys.Space`), not an edge, so holding the key auto-fires. The rate is
bounded by `CFG.bullet.cooldown` and by the 4-bullets-on-screen cap, and since bullets live ~1 s the cap is what
actually throttles sustained fire.

### Game loop and state

`loop()` ([asteroids.html:990](asteroids.html#L990)) is `update(dt)` → clear edges → `render(now)`. `dt` is capped at 1/20 s
so a backgrounded tab cannot tunnel entities through each other on resume.

`game` ([asteroids.html:328](asteroids.html#L328)) is a single mutable object holding all state, including the entity arrays.
`game.state` is `attract | playing | paused | gameover`; `update()` branches on it early and most simulation is gated
behind a local `playing` flag, while asteroids, bullets, and particles keep drifting in non-playing states (that is
what makes the attract screen and the post-death scene move).

### Tuning

`CFG` ([asteroids.html:97](asteroids.html#L97)) holds every balance constant. **Asteroid arrays are indexed by size where
`0 = small, 1 = medium, 2 = large`** (`CFG.asteroid.radius/speed/score`) — the reverse of the visual reading order,
and the easiest thing to get wrong. Arcade-accurate values currently encoded: 20/50/100 points by size, 200/1000 for
the big/small saucer, 4 player bullets on screen at once, extra life every 10 000 points, 4 large asteroids on wave 1
and +1 per wave capped at 11 (`waveCount`).

Two deliberate departures from the original, both easily reverted: a glow (`ctx.shadowBlur`) plus screen shake on
explosions, and `CFG.ship.drag` at 0.55 — the arcade ship has almost no friction, so ~0.05 restores the original
"soap bar" handling.

### Audio

`Sfx` ([asteroids.html:134](asteroids.html#L134)) is an IIFE module wrapping WebAudio; every sound is synthesized (oscillator
blips and filtered noise bursts), there are no assets. Browsers block audio until a gesture, so `Sfx.init()` is called
from `press()` on the first key or tap and is a no-op afterwards. Thrust and saucer sounds are **persistent nodes
gain-gated to 0**, not one-shots — they must be explicitly silenced on every path that removes the ship or saucer
(death, game over, pause, blur, tab hide), otherwise the sound keeps playing over a frozen game.

The two-tone heartbeat speeds up as a wave empties; its tempo is derived from the remaining asteroid count against
`waveCount(level) * 7` (a large asteroid yields 7 fragments in total: 1 + 2 + 4).

## Architecture — skyjo.html

### Turn state machine

Everything hangs off `S.phase`: `setup → source → (swap | drawn → flip) → …`, plus `ai` while an opponent plays and
`over` at scoring. The human seat is event-driven (clicks call `onCardClick`/`onDrawClick`/`onDiscardClick`, each of
which validates the current phase), while `aiTurn()` is `async` and paces itself with `sleep()`; `S.busy` locks out
human clicks meanwhile. `render()` derives *every* affordance — which cards are `.selectable`, which piles are
`.clickable`, what the status line says — from `S.phase` and `S.current`, so a new phase only needs handling there
and in the click handlers.

The DOM is built once per game by `buildBoard()` and then mutated by `render()`; it is never rebuilt from scratch,
because the 3D flip is a CSS transition on `.card.up` that a re-render would restart.

### Responsive layout

The shared layout (see *Shared layout*), with the piles as the table. The grids are the hard part — three rows each,
mine unframed under "Toi" like the other games' hands — so `--card-w` (opponents) and `--my-card` (mine) are `clamp()`
over `min(vh, vw)`, fitted by measurement so nothing scrolls from a 1366×650 laptop viewport up to 1920×950 and on
375–412-px phones. On phones an opponent's grid sizes on its column width (`5.4vw` for three), capped by height.
Before this was measured, **desktop overflowed at every size** (132 px on a laptop, 13 px even at 1920×1000), and the
phone layout was a horizontal rail that cut the third opponent off: re-run the `fit.js` sweep after any sizing change.

### Rules that are easy to break

- A grid is 12 cells indexed `row * 4 + col`; a **column** is `[c, c+4, c+8]`. `clearColumns()` runs after *every*
  card placement and after every flip, never just at end of turn.
- Removed cards keep their cell (`removed: true`) but are pushed to the discard pile — any card-conservation
  reasoning must skip removed cells or it double-counts them.
- The round ends when play returns to `S.finisher`, which gives every other player exactly one final turn.
- All hidden cards are revealed and **counted** at scoring, so flipping a card never changes a score; it only buys
  information and pushes toward ending the round. Both AI cost models rest on this: a hidden cell is worth the
  expected value of an unseen card — `EV_HIDDEN` (5.07 = 760/150) for the simple policy, a live figure for the
  counting one.
- Doubling the finisher's score applies on ties too, but only when their total is strictly positive.

### Opponent AI

Two interchangeable policies behind one interface — `chooseDiscard(p, top) -> idx | null` and
`afterDraw(p, v) -> {kind, idx}` — selected per player via `p.policy`. Every opponent dealt to a player is
`counting`; `greedy` only plays in the bench. `aiTurn()` owns all the timing and animation; the policies are pure
decisions. **Neither policy may read `c.v` of a face-down cell**, not even its own: they get public information only.
(An earlier version cheated here.)

`greedy` (the bench baseline, "Tranquille" when the level was a choice) is the simple one: `bestPlacement()` scores
each cell as `costBefore - v`, plus `3 * v` when the placement completes a column — a signed bonus, so it correctly
*avoids* clearing columns of negative cards. Fixed thresholds then decide (`>= 2` to take the discard, `> 0.5` to swap
after drawing).

`counting` ("Redoutable", the one players meet) replaces the thresholds with a model:

- `refreshUnseen()` recomputes the distribution of cards nobody can see (deck − discard − all face-up cells − held),
  so `unseenEV` is live rather than pinned at 5.07, and `pValue(v)` gives real column-completion odds.
- `drawScore()` is a one-ply expectimax: the average, over every unseen card, of the best play it would allow.
  Comparing that against `bestPlayWith(p, discardTop)` replaces the "is the discard good enough" threshold entirely.
- `scorePosition()` prices the *end of the round*: doubling risk when not clearly ahead, versus denying opponents a
  turn. Simulated positions mark a flipped-but-unread cell `unknown` so `gridEV()` keeps valuing it at `unseenEV`
  instead of peeking.

**The pitfall that bit here:** a flat "don't end the round" bonus makes stalling look indefinitely profitable, and a
table of identical AIs then never finishes a round — no theoretical limit, the game genuinely hangs. `endPressure()`
fixes it: the bonus decays with `S.roundTurns` and goes negative past `AI.patience`, which guarantees termination.
Any future change to the ending logic must be re-checked in self-play, not just against `greedy`.

`AI` holds the five tunables. They were fitted by simulation, not by eye — see the benchmark note below.

### Benchmarking the AI

```
node tests/skyjo-bench.js 300         # duel + table à 3 contre la politique greedy
node tests/skyjo-bench.js sweep 300   # compare des réglages de l'objet AI
node tests/skyjo-bench.js stall 40    # 4 « redoutables » entre elles, la table du jeu
```

The bench seats its table with `startGame(n)` and puts AI at *every* place (`p.ai = true` on seat 0, flip two of its
cards, then `decideStarter()` + `beginTurn()` — repeated each round, since `startRound()` hands back to the human
seat).

Reference points at the shipped settings, 600 games each: **88 % wins in a 2-player duel** (50 % baseline) and
**60 % at a 3-player table** (33 % baseline), average round score 17.4 vs 29.6. Four `counting` players — the table a
player now always faces — take about 53 turns a round (worst seen 59) and never stall.

Two failure modes to watch, both of which have already happened here:

- **Games that never terminate.** Run `stall` before shipping any change to the ending logic — it must report
  `bloquées 0/N`. The duel mode cannot catch this, because `greedy` always rushes to end the round.
- **Tuning that overfits `greedy`.** Patience looks nearly free against an opponent that ends rounds early; a
  patient human will narrow the gap. `AI.patience` is the strength/pace dial — lowering it to 16 shortens rounds
  and costs about 20 points of win rate.

### Saved game

The owner asked to leave a game and come back to it: the game in progress is kept in `localStorage`, key
`gamebox.skyjo` — prefixed because on Pages the origin `ogauchard.github.io` is shared by every repository of the
account (`file://` works too). Skyjo is the first game to have it.

- **`save()` runs only at stable points**: `startRound()`, each setup flip, `beginTurn()` (yours or an AI's),
  `onDrawClick`/`onDiscardClick` — so a card you've seen can't be drawn again by reloading — and `endRound()`, which
  `forget()`s instead once the game is over. **Never in the middle of an AI turn**: resumed, that turn starts again at
  `beginTurn()`, on the same deck, and `counting` being deterministic it replays the same move (the suite compares a
  resumed page with the original, move for move).
- **Reading**: on load `showStart()` calls `readSave()` and, if there is a game, offers « Reprendre la partie » (with
  the round and the totals) beside « Nouvelle partie ». `validSave()` checks the version, the phase, the 150-card
  multiset and that a card is held exactly in `drawn`/`swap`; anything else is erased, never half-restored.
- **`restore()`** bumps `S.epoch` — the header's « Nouvelle partie » then « Reprendre » goes through it too, and the
  turn in flight on the page stops — rebuilds the board and re-enters the phase: `beginTurn()` for `source` and `ai`,
  the score sheet for `over` (`S.doubled` is saved for it), `myStatus()` for your steps.
- A new field of `S` that must survive a reload goes in `SAVED`; a change of its shape bumps `SAVE_VERSION` (old saves
  are then dropped, not migrated). Storage refused or full: the game plays without memory (tested).
- Known hole: during the 950 ms reveal of a hidden card you replace, the save is still the one before your click —
  reloading in that second shows its value for free. Safari erases a site's `localStorage` after seven days without a
  visit, unless the page was added to the home screen.

## Architecture — uno.html

### One entry point per turn

`beginTurn()` ([uno.html:736](uno.html#L736)) is the only place a turn starts, and it branches on **pending
penalties before anything else**: contest the +4, stack on it, or draw the accumulated total. Both variants and
the plain rule flow through that same branch — without stacking, `canPlay()` returns false for everything while
`S.pending > 0`, so `legalMoves()` is empty and the player just takes the cards. Adding a rule that interrupts a
turn means adding a case there, not a new call site.

`startRound()` must reset `S.phase` to `"idle"`. `beginTurn()` returns early on `phase === "over"` to stop the
chain at scoring, so a round that inherits `"over"` deals the cards and then never starts — the game hangs on
"Manche suivante". That bug shipped and was caught by the test suite; the reset is the fix.

### Legality lives in one function

`canPlay()` ([uno.html:623](uno.html#L623)) answers for every context, and **its meaning changes under a pending
penalty**: it then permits only the surenchère (a +2 or a +4 on a +2 chain, a +4 only on a +4 chain) instead of
colour/value/symbol matching. `render()` derives which hand cards are `.playable` from it, the click handlers
re-check it, and the AI picks from `legalMoves()` — so a rule change lands in one place. The test asserts every
card ever pushed to the discard was legal at the instant it was played.

Note the discard's top card and the **active colour are different things** (`S.color` vs `topCard()`): after a
joker only `S.color` matters. Never read the colour off the pile.

### Variants and format

`VAR` holds the rules for the current game, frozen from the start screen: `stack` (cumul des +2/+4), `challenge`
(contre-attaque du +4), `sevenZero`, and `match` (500 points vs. a single round). Deliberate readings, all
documented in the in-game rules panel: a +2 answers a +2 or a +4 answers it, a +4 answers only a +4; the
challenge is offered **only on an isolated +4** (`S.pending === 4`), because on a stack nobody could say who
bluffed or for how many cards; a 7 or a 0 played as the last card wins the round instead of triggering the
swap/rotation.

`S.wild4.bluff` is **private information** — it records whether the player who laid the +4 actually held the
colour. Only `doChallenge()` may read it. A policy that peeks at it is cheating, exactly like reading a hand.

### Opponent AI

One policy, `sharp` ("Redoutable"), behind the interface `pick`, `color`, `playDrawn`, `challenge`, `swapTarget`,
reached through `policyOf(p)` (a `function`, so the test can wrap it). It scores each move (`AI` holds the seven
tunables) against the next player's hand size, keeps a playable colour in reserve, and prices the risk of a
contestable +4. The old `simple` policy went with the level choice: Uno has no bench to keep it as a baseline.

**The policy may not look at another player's hand or the draw order.** They get `hand.length`, the discard, and
`p.pub` — the last colour each player laid and the colours they had to draw on. The test enforces this: during
every policy call it swaps the other players' `hand` arrays for a `Proxy` that counts indexed and iterated
access (`length` stays free) and asserts the count is zero.

### Termination

Hands only grow by drawing, and drawing needs a pile, so rounds terminate on their own — except in the corner
where the draw pile is empty and the discard is down to its top card. `passTurn()` counts consecutive
non-plays and `endBlockedRound()` ends the round on the lowest hand. `drawOne()` returns `null` rather than
throwing when there is nothing left; every caller handles it.

### Rendering

`render()` **rebuilds the hand and the opponents' fans from scratch** every call, because hand contents change
constantly — unlike Skyjo, whose fixed grid is built once. `shownUids` remembers which cards were on screen last
frame so only genuinely new ones get the `pop` animation. Cards are plain `<button>`s: colour background, white
border via `::after`, rotated white oval, big pip, two rotated corner marks; jokers use a four-quadrant
`conic-gradient` on the oval.

Log lines go through `says(p, second, third)`, which tutoies the human and uses the third person for the
opponents. Do not build player sentences with `il`/`elle` — the AI names carry no gender.

### Responsive layout

The shared layout (see *Shared layout*); an earlier rail + `margin-top: auto` version left ~40 % of a phone screen
blank and hid half the hand. What is Uno's own:

- **On desktop the hand is one row** that scrolls sideways when it outgrows the window.
- **On phones it wraps** onto several rows instead — every card visible, full size, never overlapping. Card width is
  computed from `--k` cards per row (`100vw`-based); `:has(> .card:nth-child(9|16|25))` raises `--k` as the hand grows
  so it doesn't swallow the table. Row gap is 12 px because a playable card lifts 7 px and carries a 3 px ring.
- The piles size themselves on the table's height (`cqh`, ratio 1.5): big with 5 cards, small with 20.

Pose hands of ~5, 13 and 20 cards when checking it, since the phone layout depends on hand size.

## Architecture — cinq-rois.html

### Rules as implemented

Official Five Crowns: 116 cards (5 suits × 3..K × 2, plus 6 jokers), 11 rounds dealing 3 to 13 cards, and the rank
equal to the deal size is wild that round (`S.wildRank = S.round + 2`). A turn is take one (deck or discard) then
discard one. Deliberate readings, all stated in the in-game rules panel:

- **Going out is automatic**: after any discard, if the remaining hand arranges with zero leftover points,
  `afterDiscard()` sets `S.finisher`. Going out is never worse than not, so there is no button. It is announced
  (phase `"out"`, `OUT_MS`, « Nora sort ! Les autres jouent un dernier tour. ») before the last turns start.
- **The discard is mandatory**, even when all n + 1 cards already form melds — so a hand of exactly two 3-card
  melds after drawing *cannot* go out. The engine models this (see below); don't "simplify" it away.
- Every other player gets exactly one final turn; `endTurn()` ends the round when play returns to the finisher.
- No laying off onto other players' melds. A meld of only wilds is legal. A natural card of the wild rank is a
  wild, never a natural — so it can't hold its own place as a natural in a run (a wild fills it instead, same result).
- Hands are **auto-arranged** for the human too: `render()` shows the optimal arrangement (green trays = melds)
  and rings in green every card whose discard would go out. Scoring uses the same optimum for everyone.
- `TURN_CAP` (400) ends a round in place, scoring hands as they stand. It exists only as a guarantee; see the AI
  pitfall below for why it was needed once.

### The arrangement engine

`arrange(hand, discard, wr)` returns `{ cost, melds, dead, discard }`: the minimum points left outside melds, and
with `discard` the card to throw (mandatory). Everything — scoring, the human's display, both AIs — goes through it,
so it must be exact and fast. `solve()` is a memoised exhaustive search:

- Naturals are counted per type (`suit * 11 + rank - 3`, 55 types, max 2 each); wilds are just a count `w`.
- It always processes the **first remaining type** `from`: leave it dead, discard it (`skip`), open a book of its
  rank (any subset of the same-rank naturals, padded with the minimum wilds), or be the **lowest natural** of a run
  in its suit. Lower types are exhausted, so no meld is missed.
- A surplus wild costs nothing once any meld exists (books have no size cap), so wilds are only ever placed where
  needed; leftover-wild value `wv` matters only when `used` is 0. Wilds *below* the opening card of a run are only
  needed when the run would run past the King.
- **Mandatory discard**: a leaf with `skip` still pending returns `INF`; discarding a wild is a separate top-level
  option (always the most expensive one — a joker before a wild-rank card).
- The memo (`ARR`) is shared across calls and keyed by the counts string + `w` + `wv` + flags; it resets when
  `wr` changes or past 400 000 entries. Choices are stored with the cost, and `arrange()` replays them to rebuild
  the melds. A 14-card hand with discard takes ~0.25 ms cold.

The pruning is where it broke: a wild extending a run was only allowed "if a natural lies ahead", written as
`run.length < 2` instead of `< 3` — so a 2-card run could never be completed by a wild. The random brute-force check
caught it (237 wrong hands out of 4 000). `cinq-rois.test.js` keeps that check: ~700 random biased hands of 3–8
cards, compared against the minimum over **all set partitions**, with an independent meld validator. Any change to
`solve()` must keep it at zero discrepancies.

### Turn flow

`S.phase`: `draw → discard` for the human (clicks on the piles, then on a hand card), `ai` while an opponent plays,
`over` at scoring. `aiTurn()` is async like Uno's; it captures `S.epoch` (bumped by `startRound()`) and bails out
after each `sleep()` if a new round or game started meanwhile. Log lines are one per turn ("prend X et défausse Y"),
through `says()` — no il/elle, same as Uno.

### Opponent AI

Interface `takeDiscard(p, top) -> bool` and `discard(p) -> card`, selected by `p.policy`. Every opponent dealt to a
player is `sharp`; `simple` only plays in the bench.

- `simple` (the bench baseline) is greedy on the engine: take the discard iff it strictly lowers the arranged cost,
  discard what `arrange(hand, true)` throws.
- `sharp` ("Redoutable", the one players meet) counts cards. `unseenClasses(p)` is the deck minus its own hand, the whole discard pile,
  and the cards other players took from the discard and still hold (`p.pub.took`, public information). Taking
  the discard must beat the **expected cost of a blind draw** by `AI.margin`. Discarding weighs the immediate cost
  against the expected cost after the next draw (`AI.hope`), over the dead cards only, and penalises cards close
  to what the next player picked up (`AI.deny`). On a final turn it just minimises the immediate cost.

**The pitfall that bit here:** an early `sharp` always took a wild from the discard. With three unrelated cards in
round 1 there is nowhere to put it, so it discarded the wild straight back — and three `sharp` players passed the
same joker around until `TURN_CAP`. The rule now is that a take must strictly beat the draw expectation; since
a blind draw can always be discarded, its expectation never exceeds the current cost, so a no-op take is impossible.
Neither policy may read another hand or `S.draw`: the test swaps them for counting `Proxy`s during every policy call.

### Benchmarking the AI

```
node tests/cinq-rois-bench.js 300        # duel + table à 3 contre la politique simple
node tests/cinq-rois-bench.js sweep 150  # compare des réglages de l'objet AI
node tests/cinq-rois-bench.js stall 40   # 4 « redoutables », la table du jeu : garde-fou jamais atteint
```

Reference points at the shipped settings, 300 games each: **76 % wins in a 2-player duel** (50 % baseline) and
**53 % at a 3-player table** (33 % baseline), average round score 8.1 vs 11.2; four `sharp` players — the table a
player now always faces — average about 10.5 turns per round, worst seen 38, far from `TURN_CAP`. The sweep is noisy at 150 games — compare the average
score per round, which moves far less than the win rate. `hope` 0.55 beat 0, 0.3 and 0.8 on that measure; `deny`
is neutral against `simple` (which never exploits the discard pile) and kept for humans. Run `stall` before shipping
any change to `takeDiscard`.

### Rendering and layout

`render()` rebuilds the hand from `arrange()` on every call (like Uno, unlike Skyjo), so the hand re-sorts itself
after each draw; `shownUids` limits the `pop` animation to new cards. Melds are `.group.meld` trays with cards
overlapped by 42 % (the corner index stays readable), dead cards sit apart and unoverlapped because they are what
you click. The wild rank gets a gold inner border and a crown, the table shows it in `#wildBadge`.

The shared layout (see *Shared layout*), with the piles and `#wildBadge` as the table. On phones the hand card width
comes from `--n`, the hand
size set inline by `renderHand()`, because CSS can't count cards spread across several meld groups: `--k =
clamp(4, n, 6)` isolated cards per row, gaps included, so up to 6 cards sit on one row and the size never grows with
the hand (it would jump on every draw). **`.group` must keep `flex-wrap: wrap`**: `#hand` is centred, so a group wider
than the hand (the dead cards, as one block) overflowed on *both* sides — from 5 isolated cards on a phone the
leftmost card vanished and the rightmost was cut, and a desktop window of 1000 px did the same with 14.

## Architecture — trou-du-cul.html

### Rules as implemented

54 cards (two jokers) dealt to the 4 players, 13 each; the 2 leftovers are shown to everyone and set aside (`S.aside`).
The engine still deals 4–6 (4 aside at five, none at six) for the tests and the bench. Ranks are stored 3..14 plus **15 for the 2**, so the natural order is just the
number; `strength(rank)` is `rank - 3`, or `15 - rank` during a revolution. A joker is stored as rank `JOKER` (16),
which is **not its value**: `comboRank(cards)` gives a combination's value — its naturals' rank, or `topRank()` (15,
or 3 during a revolution) for jokers alone. Never pass a joker's rank to `strength()`.

The rules are fixed — the start screen has no option at all, not even the length (the owner chose these house rules
and the long game; the old `VAR` object and its tests are gone). All stated in the in-game rules panel:

- **Wild jokers**: 9 + joker is a pair of 9s. Jokers alone are worth the top card.
- **Passing is final** for the trick: `S.passed` is only cleared by `endTrick()`, and `nextTurn()` skips passed
  seats. A trick ends when the turn would come back to the last player who played (`nextTurn()` returns `null`) —
  everyone else passed or was skipped.
- **Même valeur** is always on: playing the same value (same count) as the trick **skips the next player**
  (`S.trick.skipped`) for that turn only — the skipped player is not out of the trick. If the turn then comes back
  to the player who equalled, they win the trick.
- **The top value closes the trick at once** (`endTrick(true)`): a combination of 2s (3s in a revolution), jokers
  alone, or 2 + joker. Nobody may beat or equal it; its author leads next. A joker *with* naturals of another rank
  does not close anything — only the value counts. "Top" is judged **before** a carré flips the order, so a carré of
  2s closes the trick and starts a revolution.
- **The 2 is not a trump**: it needs the same count as the trick, like any card.
- **Forbidden finish**: going out on the top value (a 2, or a 3 in a revolution) **or on any combination containing a
  joker** makes you Trou du cul d'office (`p.offense` records the card). Ranking = finishers in order, the last
  holder, then the offenders, the **first** offender at the very bottom. Points are `n - 1 - position`; the game
  stops at the end of the round where someone reaches `S.target = (n - 1) × 6`: 18 points at four, six
  rounds as Président (about 8 rounds in practice). There was a short game at × 3; the owner kept only the long one.
- **Révolution** (always on) lasts until the end of the round or a counter-revolution by another carré, jokers
  counting. Wikipedia says it "ne dure qu'un tour"; read as one trick it would do almost nothing, so the common
  whole-round reading was chosen.
- Round 1 is opened by the holder of the queen of hearts (seat 0 if it was set aside); later rounds by the previous
  **Trou du cul**. Exchanges at the start of every later round: the Trou du cul's 2 best (jokers first) and the
  Vice-trou du cul's best card go automatically; then the Président gives back 2 and the Vice-président 1 **of their
  choice**. `S.gives` is the queue, the forced gives included (`forced: true`); `nextGive()` makes a forced or an
  AI give itself and announces it `GIVE_MS` (phase `"gives"`, the cards named when they are yours), and pauses in
  `phase = "give"` when the human gives back.
- Not implemented: the putsch.

### Legality and flow

`canPlayCards(cards)` is the only legality check: the renderer, the click handlers and the AIs go through it
(`legalPlays(seat)` enumerates one candidate per rank, size and number of jokers used, plus jokers alone). Equal
strength is legal because the top value never stays on the table. The suite asserts every `doPlay` was legal, made by
`S.current`, and never by a seat that passed or was just skipped; every `endTrick` either closed on the top value or
had all the others passed or skipped.

`doPlay` → optional revolution → `finish` if the hand is empty → `endRound` if one holder is left → on the top value
`closeTrick()` (phase `"close"`: the closing cards stay bright `TRICK_MS`, like a trick everyone passed) then
`endTrick(true)` → skip on an equal value → `nextTurn()`. `doPass` → `nextTurn()` or `endTrick(false)`. `aiTurn()`
checks `S.epoch` like the other games, and when its pass is the one that ends the trick it adds itself to
`S.passed` early and pauses `TRICK_MS` with its "passe" bubble shown, so the winning cards can be read before they are
cleared — which is why the test does not assert "not already passed" on `doPass`. The cleared trick stays on the
table, dimmed, as `S.lastTrick`.

### Opponent AI

`play(p, seat) -> cards | null` and `give(p, k) -> cards`. Both policies avoid finishing on a forbidden card:
`combosOf(hand)` splits a hand into `safe` groups and `banned` ones (top value, jokers alone), and when at most one
ordinary group is left they lead the banned ones first — they close the trick, so they hand the lead straight back.
`simple` (the bench baseline; every opponent dealt to a player is `sharp`) leads its weakest rank (all copies), follows with the cheapest play that breaks no group and spends no joker,
and gives back its weakest cards. `sharp` counts cards: `unseen(p, rank)` (also for `JOKER`) is what the others may
still hold, and a group is **master** when nobody can beat *or equal* it, jokers included — the top value always is.
It plays its masters before its last group, prices each follow by `strength + breakCost + jokerCost`, **passes above
`passAbove`** unless an opponent is down to `danger` cards, triggers a revolution (a carré, at most one joker) when
the rest of its hand gains from the flip, and never gives a joker back. Neither policy may read another hand; the
test enforces it with counting `Proxy`s as in Uno.

```
node tests/trou-du-cul-bench.js 300        # 1 redoutable contre 3 tranquilles, la table du jeu
node tests/trou-du-cul-bench.js sweep 400  # compare des réglages de l'objet AI (4 joueurs)
```

Reference points at the shipped settings, 300 games, one `sharp` against three `simple` — win rate (baseline 25 %)
and average points per round (baseline 1.5): **35 % · 1.73** (measured when 5- and 6-player tables still existed:
25 % · 2.21 and 20 % · 2.64).

The house rules cut `sharp`'s edge sharply (it was 51–72 % at four players under the old rules). Its old strength
was passing to save aces and coming back later in the same trick; a final pass removed that. Now `sharp` is
rarely Trou du cul (~16 % at four) but no more often Président than chance (~26 %): passing trades first places for
second places. Sweeps at 600 games found nothing better than noise (±2 points): `passAbove`, `danger`, `breakCost`,
`jokerCost`, a bonus for master follows, and "never pass with ≤ 1–2 rivals left in the trick" all land within
31–37 %. `danger 1` still collapses it (~1 %). A real gain probably needs a win-probability model that uses who has
already passed. Terminations can't stall: every trick starts with a mandatory play and passes are final.

### Rendering and layout

`render()` rebuilds the hand every call, grouped by rank (overlapped cards, weakest first in the *current* order,
so a revolution flips the hand), with the jokers as a last group whatever the order. Following a trick, one click
on a card selects the required count — its rank first, topped up with jokers; a click on a joker swaps it for a
natural in the selection, or with nothing selected takes jokers alone. Leading, clicks toggle cards within one rank
plus any jokers. Unplayable cards are darkened with `filter`, not `opacity`: inside an overlapped group,
transparency shows the card underneath. The skipped opponent gets a "sauté" bubble.

The shared layout (see *Shared layout*), with the trick as the table: `#table` is a column (trick cards, caption,
order badge) and `--trick-card` sizes on its height in `cqh`, minus 52 px for the two text lines. An empty trick shows
a dashed card outline (`#trickCards:empty::before`), like the other games' empty discard, rather than a hole. On
phones `main` gets extra top padding for the opponents' bubbles.

## Architecture — turkish.html

### Rules as implemented

From the « Le jeu de Turkish » blog (jeudeturkish.blogspot.com) and its author's answers in the comments, which
settle most questions. A tarot deck minus the trumps: 56 cards, As > Roi > Dame > Cavalier > Valet > 9 … 2, and the
**10 apart**. Ranks are stored 2–9, 11 Valet, 12 Cavalier, 13 Dame, 14 Roi, 15 As, and 10 for the 10: since a 10 never
becomes the value to beat (`S.top`), the order is just the number. Each player gets 3 face-down (`p.down`), 3
face-up on them (`p.up`) and 8 in hand.

- **You play down**: equal or lower than the last value laid, as many copies as you like — all from the hand or all
  from the face-up cards, never mixed. Colours don't count.
- **Picking up**, allowed even when you could play: you **must show a hand card** (owner's choice), which stays in hand;
  the pile joins the hand and you lead. With an empty hand you pick up directly. Showing the **7♦** reverses the
  direction, like playing it — the only effect of the show.
- **The 10 (balayette)** is legal at any time, alone or several: pile and 10s leave the game (`S.out`), you lead again;
  on an empty pile it sweeps nothing but is still discarded. **Never as your last cards** (owner's choice): `canPlayCards`
  refuses a 10 play that would empty your game, so facing a pile with only 10s you must pick up, and with only 10s to
  lead `beginTurn()` passes the lead to the next player. A face-down 10 revealed as your very last card does sweep and
  takes you out, as the blog says.
- **The 7♦** reverses the direction each time it hits the table, until the next one.
- **Face-up cards** are playable once you've played your first card of the deal (`p.started`); **face-down** only
  once your face-up cards are all gone, one at a time, blind (`doBlind`). A blind card that doesn't fit counts as the
  shown card: it goes to the hand with the pile.
- The deal ends as soon as a player has no card left; losers count everything left (hand, face-up, face-down):
  figures 10, the 10 twenty, everything else — the As included — 5. Lowest total after the chosen number of deals
  (4, 8 or 12, chosen on the start screen at the owner's request) wins. The opener rotates: you, then the next seat.

### Flow

`S.phase`: `play` (your turn), `show` (choosing the card to show after "Ramasser"), `ai`, `blind` (a face-down card
that doesn't pass, shown on the pile `BLIND_MS` before it goes with it), `over`. Three moves, each
re-checked by the click handlers: `doPlay(seat, cards)`, `doBlind(seat, idx)`, `doPickup(seat, shown)`; `place()`
handles laying (sweep, direction, going out), `take()` a pickup. After a sweep or a pickup the same seat leads.
`TURN_CAP` (1500) ends a deal in place, everyone counting their cards; it is a guarantee only, see below.

### Opponent AI

`play(p, seat) -> { kind: "play", cards } | { kind: "blind" } | { kind: "pickup", show }`. Neither policy may read
another hand or **any face-down card, its own included**; the test swaps them for counting `Proxy`s. `S.deck` (the
reference for card conservation) is kept **sorted** so the deal order can't leak. `p.known` holds what everybody
saw go into a hand (picked-up piles, shown cards) — public information.

`simple` (the bench baseline) lays its highest legal value, all copies, face-up first; sweeps when stuck; then tries a
face-down card; picks up last. `sharp` scores each play: shed cards (`AI.shed` each), lay high (`AI.unload` per rank
step, counted **once per play**), empty the face-up cards (`AI.upBonus`); it goes out whenever one play empties its
game, leads blind when its best lead is weak, sweeps with its 10s once it has ≤ `AI.tenEndgame` other cards, and when
stuck always prefers a blind card to picking up (a failed blind card only adds a now-known card to the pickup).

**The pitfall that bit here:** counting the rank bonus per copy made `sharp` lead four 7s rather than one As — and a
table of four `sharp` then looped: a four-of-a-kind picked up was re-laid at once, went round, came back (with the 7♦
flipping the direction each time). 119 deals in 800 hit `TURN_CAP`. Counting the rank once per play fixed most of it;
**`AI.patience`** fixed the rest: past 150 turns in a deal, each card laid is worth only `AI.shedLate`, the rank
alone decides, as for `simple`, which never loops. Run `stall` before shipping any change to the policy.

Tried and dropped because the bench said they lose: attacking the next player by laying low (even when it is about to
go out, with card counting to estimate its odds of answering), dumping costly cards when an opponent nears the end,
sweeping instead of burning a low card, picking up a small pile to keep low cards, laying a single copy to keep the
others (`AI.split`).

```
node tests/turkish-bench.js 2000        # 1 redoutable contre 3 tranquilles
node tests/turkish-bench.js sweep 800   # compare des réglages de l'objet AI, et les donnes bloquées de chacun
node tests/turkish-bench.js stall 400   # 4 redoutables : garde-fou jamais atteint
```

Reference points at the shipped settings: **30 % wins** over 2000 games of 4 deals (25 % baseline), **33.6 points per
deal against 40.0**; four `sharp` players: 63 turns per deal, worst 186 in 1600 deals, `TURN_CAP` never reached. The
sweep is noisy (±1 point per deal at 800 games): compare points per deal, and reject any setting that makes the table
of four loop, however strong.

### Rendering and layout

The shared layout (see *Shared layout*), with the pile as the table: last play bright, earlier cards dimmed, at most 8
shown; an empty pile shows a dashed outline, a closed one stays dimmed with "Balayette de …" / "Pli ramassé par …".
The 10 has a gold border, the 7♦ a ⇄ mark. Each opponent shows a fan of hand backs and its three spots (`.tab`): the
face-up card over the face-down one, whose edge shows below; at the end of a deal face-down cards turn over, since they
count. `render()` rebuilds the hand every call, grouped by rank (10s last), `shownUids` limiting the `pop`.

**Hands grow big here** — picking up a pile easily gives 20–30 cards — so the desktop hand card width follows `--n`
(cards) and `--g` (rank groups), both set by `renderMe()`, to keep the whole hand on one row beside the spots
(`#me` lifts the shared 1000 px cap for that). On phones the hand wraps with `--k` cards per row, growing with `--n`.

## Architecture — six-qui-prend.html

### Rules as implemented

The official rules (Wolfgang Kramer, 1994); the owner kept all three official readings: the **104 cards** whatever
the table (at four, 44 are dealt and 60 stay out, unseen), the game stops at the end of the round where someone
reaches **66 heads** (lowest total wins, ties shared), and the player of a card lower than every row **chooses** the
row to take, after seeing the cards revealed that turn. Cards are `{ uid, n, heads }`; `headsOf(n)`: 55 seven,
multiples of 11 five, of 10 three, of 5 two, the rest one — 171 in all.

- `targetRow(card)` is the placement rule, and the only one: the row whose last card is the highest below the card,
  -1 when it is below them all. `placeCard(seat, card, row)` is the only function that touches `S.rows`; it ignores
  `row` unless the card is too low. A sixth card takes the five; a too-low card takes the chosen row; either way it
  starts the row.
- **Only the head of the queue can be too low**: once placed, it is the lowest row end, so every later card has a
  row. Phase `row` therefore stops a turn at most once.
- **Terminates by construction**, no `TURN_CAP`: 40 cards on 4 rows of 5 places force at least one take per round,
  so the totals climb every round.

### Flow

A turn is `pick → place (→ row) → pick`. `beginTurn()` resets `S.chosen` and calls `aiTurn()`: the opponents choose
one after the other, `THINK_MS` apart. The last choice — theirs, or the human's (`onCardClick(uid)` selects and
previews the row, a second click or « Poser » plays) — calls `reveal()`, which moves the chosen cards from the hands
to `S.queue`, ascending, and adds them to `S.seen`. `resolveTurn()` places them one at a time with `sleep()`
(`S.placing` is what the renderer shows: the incoming card in its slot, or the row in red while it is taken), stops
in phase `row` when the human's card is too low, and `onRowClick(r)` resumes it with `resolveTurn(r)`. `aiTurn()`
re-reads `p.ai` before each choice (`findIndex`): that is how the bench hands seat 0 to the computer right after
`startGame()`. Card conservation: hands + rows + queue + piles + `S.out` = 104; a chosen card stays in its hand
until `reveal()`.

### Opponent AI

`pick(p, seat) -> card` and `row(p, seat, card) -> index`. Hidden from the policies: the other hands, `S.chosen`
before the reveal, and `S.out` (never dealt) — the test swaps all three for counting `Proxy`s. Public: their own hand,
the rows, `S.seen` (starting rows + every card revealed this round), and for `row` the revealed cards still queued.

- `simple` (bench baseline): plays the card that takes nothing and lands closest to its row end, otherwise the
  cheapest one if nobody else played; too low, the cheapest row.
- `sharp` ("Redoutable"): Monte Carlo with rollouts. The numbers it has not seen this round hide the other hands among
  the 60 never dealt. `AI.samples` times, it deals each opponent a hand from them, tries each of its own cards
  against it — this turn, then the rest of the round (`AI.depth` turns), everybody playing like `simple`, the
  opponents at random with probability `AI.noise` — and keeps the card that takes the fewest heads on average. Too
  low, it takes the cheapest row, minus `AI.spite` per head the queued cards will then make the others take (exact:
  they are public).

**What the bench taught.** The rollout is the whole strength: one turn of Monte Carlo alone wins about 35 %, the
rest of the round about 55 %. **`noise 0` overfits**: the opponent model is then exactly `simple`, so it wins more
against `simple` (60 %), but between sharps it loses (11.6 heads a round against 11.0 for `noise 0.3`). Judge a
change to the opponent model in a table of sharps, not only against `simple`.

**Cost.** `playOn()` allocates nothing (insertion sort into a reused buffer); a first decision (10 cards) takes about
30 ms in Node at the shipped settings, three per turn. The test runs its full games with `AI.samples = 20`: they check
the rules, not the strength.

```
node tests/six-qui-prend-bench.js 600        # 1 redoutable contre 3 tranquilles
node tests/six-qui-prend-bench.js sweep 400  # compare des réglages de l'objet AI
node tests/six-qui-prend-bench.js stall 100  # 4 redoutables : durée des parties
```

Reference points at the shipped settings: **57.8 % wins** over 600 games to 66 heads against three `simple` (25 %
baseline), **8.6 heads a round against 13.8**. Between sharps, at a table of two against two over 200 games: the
shipped settings beat `depth 0` 38.5 % to 11.5 % (9.9 heads a round against 14.5), and `noise 0` 27.6 % to 22.4 %
(11.0 against 11.6). Four sharps — the table a player faces — take 4.7 rounds a game, 7 at most over 100
games, none stuck.

### Rendering and layout

The shared layout (see *Shared layout*), with the rows as the table. Each `.line` is a heads count and six slots;
the sixth, dashed red, is where a card that takes lands during `TAKE_MS`. The row cards size on `#rows`, not
`#table`: a container query can't style its own container, and `@container (min-aspect-ratio: 12 / 5)` switches
the rows to **2 × 2** when the table is wide and short — 92-px cards on a 1366×650 laptop instead of 37. The
opponent panel adds `.played`, the card they chose (a back until the reveal); yours stays raised in your hand
(`.chosen`) until placed. **Don't call a hand-card state `played`**: it picks up the `.played` container's size —
the revealed card shrank to 40 px in the hand. `#actions` always holds one « Poser » button, disabled outside the
choice: on phones an empty `#actions` collapses, and the table would resize twice per turn. On phones the hand is
5 cards per row at a fixed width, so cards never resize as the hand shrinks. Card faces are tinted by heads (white 1,
blue 2, yellow 3, red 5, violet 7), with the heads drawn by a CSS mask of an inline SVG bull (`--bull`).

## Architecture — rikiki.html

### Rules as implemented

The French Wikipedia article « Ascenseur (jeu de cartes) » (also Rikiki, Escalier, Grimpette), with the owner's
choices, all fixed — no option on the start screen — and all stated in the rules panel:

- 52 cards, the As high. **25 rounds**: one card each, one more every round up to 13, then back down to 1
  (`dealsFor(n)`: up to ⌊52 / n⌋, the engine still seats 2–6). The dealer rotates every round
  (`S.dealer = (S.firstDealer + round − 1) % n`) and the first dealer from one game to the next (`S.games`): seat 3 at
  the first game, so you bid and lead first.
- **Trump**: the next card of the deck is turned (`S.turned`, public, out of play); at 13 cards none is left and the
  round is played **without trump** (`S.trump = −1`). The cards never dealt are `S.out`, hidden from everybody.
- **Bids** from the dealer's neighbour, in turn, 0 to the hand size; the **dealer bids last and may not make the total
  equal the number of tricks** (`forbiddenBid()`; nothing is forbidden once the other bids already exceed it).
- **Play**: the dealer's neighbour leads, the winner of a trick leads the next. You must **follow suit**; void,
  anything goes — **no obligation to trump nor to overtrump** (the article: « généralement pas obligatoire de monter à
  l'atout »).
- **Scoring**: exact, 10 + 1 per trick (a bid of 0 made is worth 10); missed, −1 per trick of difference — the
  article's main rule, its « 0 point » variant was not taken. Highest total after 25 rounds, ties shared.
- **On the forehead** (« au front », the article's Tarot africain variant, chosen by the owner for the two one-card
  rounds): everyone sees the others' cards, not their own, and bids on that. The cards then fall by themselves in turn
  order (phase `"front"`, yours too): with one card there is nothing to choose.

### Legality and flow

`canPlay(seat, card)` is the only card rule, `canBid`/`legalBids`/`forbiddenBid` the bid rule: the renderer, the clicks
and the AIs go through them. `trickWinner()` rests on `beats(a, b)`: same suit, the higher; otherwise only a trump
takes. `S.phase`: `bid` (your bid), `play` (your card), `ai` (an opponent bids or plays), `front` (a one-card round's
card falls), `trick` (the full trick stays `TRICK_MS`, its winner ringed and named), `over`. `beginTurn()` is the only
place a turn starts; the bidding lasts while `bidding()` (someone's `bid` is still `null`). `doBid` passes to the next
seat — after the dealer, to the neighbour, who leads; `doPlay` calls `closeTrick()` at the n-th card, then `endTrick()`
(winner + 1, `S.history`, `S.lastTrick` shown dimmed until the next card), and `endRound()` once the hands are empty.
**Terminates by construction**: 25 rounds of a fixed number of tricks, no `TURN_CAP`.

Your input: a click on a number in the table selects it, a second click (or « Annoncer ») bids; a click on a card
selects it — its ghost shows in its slot and the status says whether it would take the trick so far — and a second
click (or « Jouer ») plays it.

The suite checks every bid (order, seat, dealer rule) and every card (seat, leader, following suit) when it is made,
every trick's winner against an independent reading (highest trump, else highest of the suit led), every deal (size,
dealer, trump, cards out), and every round's score; plus card conservation (hands, trick, history, turned, out = 52).

### Opponent AI

`bid(p, seat)` and `play(p, seat)`, sanitised by `chooseBid`/`chooseCard`. Hidden from the policies: the other hands
and `S.out` — except in a one-card round, where it is the reverse: `bid` sees the others' cards but **not its own**,
and `play` is never called. The test swaps the hands accordingly for counting `Proxy`s: the others' hands and `S.out`
normally, the player's own hand on the forehead.

- `simple` (bench baseline): bids `handStrength()` — big trumps 1, middle ones 0.6, small ones 0.35, non-trump Aces
  0.8, Kings 0.4 in a hand of four or more — rounded to the nearest legal bid; plays « au plus juste » (`greedyIdx`:
  takes with its lowest winning card while it is short, ducks with its highest losing card once its count is made);
  bids 0 on the forehead.
- `sharp` (« Redoutable ») simulates, like 6 qui prend. `AI.samples` times it deals the cards it can't see to the
  others (`dealHidden`, never a suit a player has shown void in: `voidsOf()`), then plays the rest of the round with
  everyone on `greedyIdx` toward their bid, the opponents at random `AI.noise` of the time; each sampled deal weighs
  `AI.fit` per trick of gap between what the sampled hand promises (`handStrength`, with the cards that player already
  played) and the bid that player made (`plausibility`). It bids the number, then plays the card, with the best average
  contract. Cards are integers in the simulations (`id = 13 × suit + rank − 2`) and `rollout()` allocates nothing.
  On the forehead, `frontChance(seat)` tries each card it can't see as its own; every earlier bidder saw that card and
  is assumed to have bid 1 exactly when their own chance was over one half (`AI.trust` in that model), so the bids
  make each candidate more or less likely. The test's case: Yuki leads A♠ and you take only with a heart; Yuki bidding
  0 lifts your chance from 0.1 to 0.5.

```
node tests/rikiki-bench.js 300          # 1 redoutable contre 3 tranquilles
node tests/rikiki-bench.js sweep 200    # compare des réglages de l'objet AI
node tests/rikiki-bench.js face 200     # chaque réglage contre le livré, 2 redoutables contre 2
node tests/rikiki-bench.js stall 30     # 4 redoutables : durée des parties à l'écran
```

Reference points at the shipped settings: **88.3 % wins** over 400 games against three `simple` (25 % baseline),
**7.75 points a round against 4.95**, contracts made 70.4 % of the time against 51.2 %. Against `simple` every setting
lands within the noise (83–88 %, 7.5–7.8 points a round at 200 games: `noise` 0 or 0.3, `fit` 0.35 or 1, `spite`
0.3, `trust` 0.6 or 0.9), so the settings were chosen two against two, with `face`: 120 samples beat 60 (56.0 % to
44.0 %, 6.77 points a round against 6.48); `fit 1` — no weighting by the bids — loses a little (6.51 against 6.68);
`noise 0` draws (6.47 against 6.50). 250 samples beat 120 again (55.8 % to 44.3 %, 6.84 against 6.63) but cost twice
as much: a 13-card bid takes 27 ms at most in Node at 120 samples, 58 ms at 250, several times that on a phone, on
top of the AI's pause — `AI.samples` is the strength/cost dial. `trust` only matters in the two one-card rounds and
can't be measured at this scale. Four sharps, the table a player faces, make 61.8 % of their contracts (6.6 points a
round); a game lasts **14.4 minutes** on screen at the AI's pace (`stall` sums the delays), plus the player's own
decisions — about the same every game, since the 25 rounds always make 169 tricks.

### Rendering and layout

The shared layout (see *Shared layout*). The table: during the bidding, the turned card (or a dashed « sans atout »)
and the numbers 0 to the hand size (`#bidPick`, there for the whole bidding and active at your turn, the forbidden one
struck through: the table doesn't resize between bids); during play, the trick, one slot per player in playing order —
the name under the card, the leader in bold, a dashed slot until played, the winner ringed — and the last trick dimmed
until the next card. `#tableInfo` gives the trump and the bids' total. Opponents: name, a chip (the bid during the
bidding, then tricks / bid: green when exact, red once the contract can't be made), score, a fan of backs, a « donne »
bubble, then the round's points. On the forehead their fan becomes their card face up (`--front-card`, the fan's
height fixed for the round), and yours stays a back in your hand. The hand is grouped by suit, trump first, then the
colour cycle from it, so black and red always alternate; trumps carry a gold inner border, unplayable cards are
darkened (`filter`). `#actions` always holds one button (« Annoncer » / « Jouer »). Card sizes in `cqh`/`cqw`;
`#table.bidding` sizes the turned card leaving room for two rows of numbers. The `fit.js` sweep fits at every size,
13-card bidding on an iPhone SE included.

## Architecture — solitaire.html

### Rules as implemented

Traditional Klondike with the owner's choices, all fixed — no option on the start screen — and all stated in the rules
panel. **Played alone**: the only game here without opponents (the owner chose the real patience over four players
racing on the same deal), so there is no `#opponents`, no `#me`, no `PLAYERS`; `startGame()` just deals.

- 52 cards: seven columns of 1 to 7 cards, the last one face up, 24 in the talon. Four foundations, Ace to King, and
  **the foundation index is the suit** (♠ ♥ ♣ ♦, the order of `SUIT_SYM`).
- Columns build down in alternating colours; a face-up card moves with everything on it; an empty column takes only a
  King, with its run. A card left uncovered turns over by itself (`doMove`).
- **The talon is drawn by three** and only the top of the waste plays; empty, the waste turns back into a talon in the
  same order, **without limit** (owner's choice: the traditional three, unlimited passes). `doDraw()` moves the cards
  one at a time onto the waste, which is the order a packet of three turned over gives.
- A foundation card **may come back down** onto a column (the usual reading).
- **Aids** (owner's choice): Undo without limit, a hint, and the auto-finish. The auto-finish starts when talon and
  waste are empty and every card is face up: each column then descends, so its last card is its smallest, and the
  smallest of all can always go up — always winnable. It waits for an empty talon because with cards left there the
  draw-by-three order can keep one out of reach.
- Won when the 52 cards are up. Nothing else ends a deal — some deals can't be won, « Nouvelle partie » deals another;
  after a full turn of the talon with nothing moved (`stuck()`) the status says so. No score: the win sheet gives the
  moves, the time, the talon turns, the hints asked, the undos, and the deals won since the page opened.

### Flow and input

`S.phase`: `play` → `auto` (one card up every `AUTO_MS`) → `over` (the sheet after `END_MS`). Two actions,
`doDraw()` and `doMove(src, dst)`, each pushing a `snapshot()` on `S.undo` first. A source is `{ at: "w" }` (the
waste's top), `{ at: "f", i }` (a foundation's top) or `{ at: "c", i, k }` (card k of column i and everything on it);
a destination is `{ at: "f", i }` or `{ at: "c", i }`. `canPlace`/`canMove` is the only rule: the renderer, the clicks,
the hint and the tests all go through it.

**One click moves, a drag chooses** (the owner's request: there used to be a click to select, then a click on the
place or a second click on the card). A click sends the card, with what lies on it, to `bestTarget()`: the
foundations, then an occupied column, then an empty one. With nowhere to go it shakes (`S.nogo`, `.nogo`) and the
status says so, until the next action. **A foundation card never comes down on a click**, only by dragging: a stray tap
on the top row would undo a foundation. The drag is a thin pointer layer on `#table` (`onPointerDown/Move/Up`): a press
on a face-up card becomes a drag past `DRAG_PX` (6 px), below that the browser's click does the rest. Once it starts,
`#table` takes the pointer capture — `render()` rebuilds the cards but never the table, and the touch implicit capture
on the card would die with it — the cards go into a `.ghost` layer on `body` (`position: fixed`, `--cw` copied in px),
`S.drag` makes `render()` hide them in place (`.lifted`, showing the card beneath on the waste or a foundation) and
ring the legal places, and the one the first card covers most is marked `.over`. Released, they go to that place
(`onDrop`) if it covers **at least a quarter of the card** — so a card put down just beside its column doesn't jump to
the neighbour — otherwise the ghost glides home (`HOME_MS`). `swallow` eats the click a browser may send right after the
`pointerup`, and only that one (reset on a timer). `cardNodes`/`placeNodes`, filled by `render()`, are what the layer
measures; the suite drives the real handlers over a hand-made geometry by patching `FakeEl.prototype.getBoundingClientRect`.

Each card carries `seen`: the player has seen it once (drawn from the talon, or hidden again by Undo). Undo restores
piles, faces and counters, never `seen` — the player saw the card. `S.trail` holds a hash of each position reached
(draws excluded), truncated by Undo.

### The hint (the AI)

The hint is `chooseMove("sharp")`. A policy returns `{ draw: true }` or `{ src, dst, draws }`: draw `draws` times,
then move. `playMove()` plays all of it at once for the tests and the bench; on screen the hint only shows the first
step (the talon ringed, « tire le talon 2 fois pour faire venir 7♥, puis pose-la sur 8♠ »). Policies read only
`publicView()`, where a card never seen is −1; talon and waste are one sequence `T`, in the order the cards come out,
`p` of them on the waste (`talonAfter()`, `talonReach()`).

- `simple` (bench baseline): a card to the foundations, else a run that uncovers a card (the tallest column first),
  else the waste onto a column, else draw. Every move advances, so it can't loop; the bench stops it after a full turn
  of the talon with nothing moved.
- `sharp`: (1) a **safe** foundation move — an Ace, a 2, or a card whose two opposite-colour foundations already reach
  the rank below, so nothing will ever need to go on it; (2) **draw while the talon hides cards never seen**: with
  unlimited passes drawing costs nothing (every card seen in the first pass comes back at the same place in the next),
  and the rest is better decided knowing the talon; (3) a **plan**: an iterative-deepening search over the public
  position (`AI.depth` moves, `AI.nodes` positions, a transposition table that also cuts the back-and-forths), scored by
  `evalNode()`: cards up, hidden cards (plus `tall` × hidden² per column, to dig the tallest first), empty columns,
  talon size, and a foundation more than two ranks ahead of the other colour. A card uncovered during the plan is
  unknown (−2): nothing goes on it, it doesn't move, and the column counts as dug. Talon moves are whole: every talon
  card that drawing alone can bring to the top is a move, with its number of draws. `genMoves` prunes: a run is split
  only if the card it uncovers can go up or take a card that is waiting; a foundation card comes down only to take
  one; a King goes only to the first empty column, never from a column it already heads. `sharp` plays the first move
  of the best plan if it beats the current position, and **never a move back to a position already in `S.trail`** —
  so a game can't loop: every card move reaches a new position, and draws alone happen only while unseen cards remain.

Neither policy may read a card never seen: the test turns every unseen card into a counting `Proxy` during each policy
call (`up` and `seen` stay free), and checks that the policies change nothing and never call `Math.random`.

```
node tests/solitaire-bench.js 400        # sharp et simple sur les mêmes 400 donnes
node tests/solitaire-bench.js sweep 150  # réglages de l'objet AI, sur les mêmes donnes
node tests/solitaire-bench.js stall 300  # sharp seul : terminaison, longueur des parties, temps de décision
```

There is no table, so the bench deals the same seeded decks to every policy and compares them deal by deal (« +x /
−y donnes contre le livré »), far less noisy than two separate win rates. A deal counts as won as soon as the
auto-finish starts.

Reference points at the shipped settings, 400 deals: **`sharp` wins 36.0 %**, 20.5 cards up on average, 88 moves;
`simple` 2.0 %, 6.1 cards — it never wins a deal `sharp` loses (8 won by both, 136 by `sharp` alone). A decision takes
about 15 ms in Node, 70 ms at worst (a hint on a phone: several times that, on a click). The sweep, 150 deals (shipped
40.0 % on those): no setting beats the shipped one. `depth 4` loses 9 points (+8 / −22 deals), `nodes 1500` 5;
`depth 8` and `nodes 10000` gain nothing (39.3 %, 38.0 %) at twice the time; `tall 0` loses 8 (digging the tallest
column first matters), `ahead 0` 6, `talon 4` 7, `found` 3 or 8 four or five; `talon 1`, `empty` 2 or 9, `tall 2`,
`down 15` land within a deal or two. The weights were first guesses, not fitted to those deals. A worst decision time
of minutes in a sweep is the machine sleeping, not the search: replayed, the same deals (seeded, `sharp` is
deterministic) never pass 184 ms. `stall`, 300 deals: none reaches the 3000-move guard, the longest game is 179 moves.

### Rendering and layout

The shared layout with only `#table`, `#status`, `#log` and `#actions` (« Annuler », « Indice », always there). The
table is a grid seven cards wide: the top row — the talon with its count (↻ when only the waste is left), the waste
over two columns with the last draw fanned, the four foundations showing their suit when empty — then the seven
columns. `--cw` is the smaller of seven across the width and `(100cqh − gap) / 5.6` (the top row plus a column of five
hidden and seven visible cards), at most 118 px. Column cards are absolutely positioned: `--a` hidden and `--b`
visible cards above them, offsets `--dy` and `--uy`; `--uy` shrinks (`clamp` on `100cqh`) when a column wouldn't fit,
so even six hidden cards under a King-to-2 run fits a 1366×650 laptop, corners tight. On phones seven cards across
leave half the height free, so `--uy-max` goes from .36 to .56 of a card: a wider strip under the finger. The corner
index is on one line, all that shows of a covered card. Cards are `<button>`s with `touch-action: none` (a finger on a
card drags it: no scroll, no double-tap zoom), and `.card:hover` puts back their own face (`--face`), which the shared button hover would
paint over. The hint ring is static plus a glow animation: `fit.js` switches animations off, and an animation-only ring
vanished from the captures. The `fit.js` sweep fits at every size, the worst column included.

## Architecture — cinq-mille.html

### Rules as implemented

The French Wikipedia article « 5 000 (jeu) », with the owner's house rules: five dice; a 1 scores 100 and a 5 scores
50 on their own; a **brelan** is 100 × the face except **1s at 700**; a **full** (x x y y y) is **the brelan × 2**;
both **suites** (1–5, 2–6) are **1000**; **five of a kind is a full** (the brelan × 2: five 1s 1400, five 5s 1000, five
2s 400 and a main pleine). The game ends at **exactly 5000** (the article's variant). Two of the article's variants,
as fixed rules: **three ballots in a row** put the score back to 0, and a turn's gain is only banked if it is a
**multiple of 100**. The owner's own reading of the article's "main pleine": once all five dice have scored — in one
throw *or over several* — all five may be thrown again. And **every scoring die is kept** (owner's rule): after a
throw there is nothing to choose but to bank or throw again. Readings chosen here, all stated in the rules panel:

- **Exactly 5000**: the bank that makes 5000 wins at once. A throw whose scoring dice would take the score past
  5000 (at 4900, a 1 and a 5 make 5050) **loses the turn but is not a ballot** — the owner's ruling: the throw
  scored.
- **A ballot is only the first throw of a turn**, the five dice, scoring nothing (owner's ruling). Once it has
  scored — a single 1 or 5 is enough — the turn can no longer end in a ballot: a later throw that scores nothing,
  a main pleine of five thrown again included, loses the turn's points and that's all (`p.last.kind` « lost »). A
  ballot itself never loses points, there are none yet; its only cost is the series.
- **Three ballots in a row** means three consecutive turns ending in a ballot: any other turn — banked, lost on a
  later throw, or past 5000 — **breaks the series** (`fails` back to 0). The owner didn't say; "in a row" was read
  strictly. A reset is rare now: 7.7 % per turn, cubed — the bench sees about one per hundred player-games.
- **Opening**: the first gain must be ≥ 500 (and a multiple of 100, like any gain). Falling to zero after three
  ballots **does not close** a player again.
- **Figures are made in one throw**, and suites and fulls need the five dice of a single throw. No four-of-a-kind
  figure: four 2s are a brelan and a dead 2, four 1s are 800.
- **The dice kept** are the largest part of the throw in which every die scores, read at its best: 1 1 1 5 5 is a
  full at 1400, not 700 + 100; of 2 2 2 2 5, the brelan and the 5 are kept and the fourth 2 is thrown again.
- **Taking over a turn** (owner's rule): when a player banks, the next player may take the turn over instead of
  throwing five dice from zero — the turn's points, the dice kept on the table, and the dice still free, which is
  always 1 to 5 since five kept dice are free again (a main pleine banked hands over all five, owner's ruling). The
  banker keeps what they banked. The owner's readings: the points taken over **count toward the opening** and the
  multiple of 100 like any turn total; a taken-over turn **never ends in a ballot**, even when its first throw is
  five dice — it is a « lost » turn and breaks the ballot series; it can be taken over **in a chain**. One reading
  chosen here: no offer when the points already make what the next player lacks (at 4700, 300 points could only
  bust).
- The first player rotates from one game to the next (`S.starter = S.games++ % n`); the human starts the first.

### Scoring and legality

`combo(vals)` is the only scorer: `{ pts, name }`, 0 if a die doesn't score; `scoreOf` is its `pts`. `keptOf(dice)`
gives the dice a throw makes you keep (`{ dice, pts, name }`, most dice then most points; empty if nothing scores);
`throwDice()` stores it in `S.keep`, and the renderer, the AIs and `OUTCOMES` all read it. `room()` = 5000 − score −
turn points. `cashable(opened, t)` is the bank rule (t > 0, multiple of 100, ≥ 500 until opened); `canRoll(seat)`
is "a scoring throw is on the table", `canBank(seat)` adds that rule on the new turn total, `canResume(seat)` is
"a turn to take over, before the first throw". The suite compares
`combo` and `keptOf` against an independent partition-based scorer on all 461 multisets of 1–5 dice.

### Flow

`S.phase`: `roll` (a turn starts: five dice to throw) → `keep` (a scoring throw to sort) → `keep` … → bank, or
`lost` (shown `BALLOT_MS`, then `nextTurn()`), and `over`. `beginTurn()` is the only place a turn starts.
`throwDice()` throws `S.free` dice through `rollDie()` and calls `loseTurn(why)` itself when the turn is lost —
`"ballot"` when nothing scores on the first throw (`S.turnPts` still 0, since kept dice always score: `fails` + 1,
zero at three), `"lost"` when nothing scores later, `"bust"` when the scoring dice would pass 5000 (`S.keep` stays
set so the dice show); the last two put `fails` back to 0. `keepDice()` moves `S.keep` to
`S.kept`, adds its points to `S.turnPts`, and on a main pleine resets `S.free` to 5, folding the turn so far into
`S.carried`. `doRoll(seat)`/`doBank(seat)` = keep, then throw or `bank()`. `aiTurn()` throws, shows the kept dice
and its plan for `KEEP_MS`, then relaunches or banks; it checks `S.epoch` and the seat after every `await`.
`decide(seat)` sanitises the policy's answer (an illegal bank → throw again).

**Taking over**: a bank that doesn't win sets `S.offer = { from, pts, free, kept, carried }` just before
`nextTurn()`; `beginTurn()` drops it when `pts` already reaches what the new player lacks, and the first
`throwDice()` of a turn clears it — throwing five dice *is* declining, so a turn that ends any other way never leaves
an offer. `takeOffer(seat)` copies it into the turn (`S.turnPts`, `S.free`, `S.kept`, `S.carried`), sets
`S.resumed = { from, pts }` for the log and the status, and the first throw follows. Nothing else changes: with
`S.turnPts > 0`, `throwDice()` already calls a failed throw « lost », never « ballot ». `aiTurn()` decides at once
(`wantsResume(seat)`, sanitised like `decide`) and shows it for `KEEP_MS` before the first throw.

**Termination**: no `TURN_CAP`. Every throw has at least a 7.7 % chance of scoring nothing (600 five-dice throws
in 7776; fewer dice, more), so every turn ends; and every round of turns has a chance of taking someone to
exactly 5000 (with 100 missing, a lone 1 or two lone 5s do it — about 23 % of turns). Taking over can't loop: it is
part of a turn, and a turn still ends on a bank or a failed throw. Games are long: four sharps take 15.3 rounds, 32
at most over 500 games, none stuck (17.3 before turns could be taken over).

### Opponent AI

`decide(p, seat) -> { bank }`, after each scoring throw: the kept dice are imposed (`S.keep`), the only choice is to
bank or throw again; and `resume(p, seat) -> bool` at the start of a turn with an offer. **Nothing is hidden in
5000** — dice, scores, ballot counts are public — so the suite's anti-cheat check becomes a purity check: during
every policy call the game state must not change and `Math.random` must not be called.

- `simple` (bench baseline): banks as soon as it may from 400, or from 200 with fewer than 3 dice to throw; takes
  over a main pleine, or 300 points or more with 3 or 4 dice.
- `sharp` ("Redoutable") computes. `OUTCOMES[n]` holds every throw of n dice as a multiset (probability, dice kept,
  points in steps of 50; flat typed arrays). `solve(need, …)` is a dynamic programme over (turn points 0 to what is
  missing, dice to throw 1–5): the value of throwing again, played optimally — the opening and the multiples of 100
  included. A throw that scores nothing or would pass 5000 is worth 0. **Banking hands the turn over**:
  `bankAt(t, n)` is worth the points minus `AI.gift` × what the next player would gain by taking over t points and
  n dice (`resumeGain`: their own table's value of that state minus that of five fresh dice, from `valueTable`
  without the gift term, so the recursion stops there). **Making 5000 ends the turn**: a winning bank is
  always taken, and the programme banks the winning state on the spot. A winning state is worth `win` more, `win` =
  `AI.win` + `AI.threat` × q / (1 − q) (`winBonus`), q being the chance that some opponent reaches 5000 in their next
  turn playing all out (`reachProb`, the same programme with bank = 1 only at the target), rounded to 0.05.
  `tableOf(seat)` caches a table by its own (opened, need, win), the next player's, and `AI.gift`. **Taking over**:
  the same table's value of the offered state against that of five fresh dice; **ballots enter only there** — five
  fresh dice risk one (7.7 %), priced `P_BALLOT` ^ (3 − ballots in a row) × score, which matters only at two in a
  row. After a scoring throw the turn can't end in a ballot, so `decide` ignores them (an `AI.zero` term priced the
  third ballot while any failed throw counted; it went with that rule).

Its thresholds, mid-game (2000 points, the next player at 1000): bank from 200 with one to three dice left, from 600
with four, from **2100** with five — banking a main pleine hands over five dice and the points, so it throws it again
far longer than the 900 it banked at before turns could be taken over. It takes over from 900 points with one die,
600 with two, 400 with three, 200 with four, always with five; 300 and three dice only after two ballots in a row. At
4500 with 400 and two dice left it banks, unless an opponent sits at 4900 — then it goes for the 500 missing.

**The pitfall that bit here** (while the game still ended at *at least* 5000): the first version gave every winning
bank a flat bonus (`AI.win` 1500). That made it chase 5000 from too far, and it lost on both benches (as measured
then, with the bench bias described below; under the current rules `win` 1500 draws and only 4000 loses). But with no
bonus at all, a points-only programme would throw a winning main pleine again (a 1400 full when 300 were missing
was worth more as points if thrown again). Hence the stop: a win is taken as soon as it is there, and the programme
knows it, so `win` can be 0. With the exact end, nothing can be kept past 5000 anyway, but the stop stays, and both
cases are tested directly.

```
node tests/cinq-mille-bench.js 2000                            # 1 redoutable contre 3 tranquilles
node tests/cinq-mille-bench.js sweep 2000 "livré,threat 1000"  # réglages de l'objet AI (tous sans 4e argument)
node tests/cinq-mille-bench.js face 2000                       # chaque réglage contre le livré, 2 redoutables contre 2
node tests/cinq-mille-bench.js stall 400                       # 4 redoutables : durée des parties
```

Reference points at the shipped settings and the current rules, 2000 games against three `simple` (25 % baseline),
the sharp's place in the turn order rotating: **31.9 %, 32.3 % and 30.4 % wins** in three runs, 291–294 points
banked a turn against 278–280; it takes over 47 % of the turns left to it, `simple` 24 %; 0.00 resets to zero a
game, 14.5 rounds. Taking over gave it something to decide again: before, with every scoring die kept, its points a
turn were `simple`'s (229–233 against 228–229) and its 27–28 % all came from the end of the game. `AI.gift` is the
defensive half: against `simple`, which takes over crudely and never prices what it leaves, every value from 0 to 1
lands within the noise (29.9–32.4 %), but two against two `gift 0` loses 43.8 % to the shipped 0.5, while 0.25, 0.75
and 1 draw (48.9–49.5 %). The end of the game still counts, less than before the rule: `threat 0` makes 29.6 % and
loses 46.6 % two against two (23.1 % and 48.5 % before), `threat` 1000 and 5000 stay within the noise (33.0 % and
48.7 %, 32.2 % and 51.5 %); `win 4000` loses on both benches (27.0 %, 46.3 %), `win 1500` changes nothing (32.2 %,
48.8 %). Judge at 2000 games (±2 points) and on **both** benches.

**The bench used to seat the sharp in the first player's chair at every game**: `seats[i % 4] = "sharp"` while the
game rotates its first player by `S.games++ % 4`, so the two moved in step whenever `S.games` started on a multiple
of 4 — always in the default and `face` modes, and in `sweep` at 2000 games. Starting is worth 2–3 points (2000
games of four identical players, wins by place in the turn order: 27.9 / 25.9 / 23.9 / 22.2 % for `simple`, 26.8 /
26.8 / 23.9 / 22.6 % for `sharp`). It now rotates relative to the first player (`seats[(S.games + i) % 4]`), and
`face` alternates which side starts. Every figure measured before carried the bias: 27.8 and 30.6 % for the shipped
AI; `win 1500` at 31.4 % and "losing 45.4 % to the shipped AI" (it draws); `threat 0` at 27.8 % and "losing
45.9 %". `sweep` at 600 games was worse off: 750 games per setting moved the sharp from first to third place every
other setting, a 4-point swing between settings — likely part of why 600 games "sent this tuning the wrong way
twice". Older figures, all with the bias and no longer reproducible: with any failed throw a ballot it won 33.5 %;
when it could still choose its dice, 50.8 % (keeping a lone 1, or one 5 of two to land on a hundred, was most of its
strength); under the first rules (the end at *at least* 5000), `win 1500` made 44.7 % and 44.9 %.

### Rendering and layout

The shared layout (see *Shared layout*) with dice for cards: the table (`#board`) is the dice kept this turn, small
and grouped by throw with their points (a « main pleine » chip once five have been thrown again), the current throw,
and the turn total; with nothing thrown, dashed slots for the free dice. Dice are `<button class="die vN">` with a 3 × 3
grid of pips, the 1 red; `.sel` lifts the kept dice, `.dead` greys a lost turn, `.roll` animates new uids only
(`shownUids`). `--die` sizes on the table in `cqh`/`cqw` (1.5 dice + 82 px high, 6 dice wide). Opponents show their
score, a gauge to 5000 (`.meter`), « à ouvrir » and one ✗ per ballot in a row, and a bubble with their last turn;
`#me` is the same, without a hand. `#actions` always holds « Lancer/Relancer » and « Encaisser », so the table never
resizes during a turn; at the start of a turn you may take over, « Encaisser » (which could bank nothing) becomes
« Reprendre N » beside « Lancer les 5 dés ». Until you choose, the turn left to you stays on the table, dimmed
(`#board.offer`): its kept dice, its free slots, « À reprendre N ». The `fit.js` sweep fits at every size, the
fullest tray (main pleine + three groups) included.

## Architecture — killer.html

### Rules as implemented

The base rules of the French Wikipedia article « Killer (jeu de dés) », none of its additional rules (Terminator,
Zombie, mythic and legendary throws, Get 11 / 24 — the owner's choice), with the readings chosen with the owner, all
stated in the rules panel:

- **Everyone starts with 25 HP** (`START_HP`, owner's choice): the article has each player throw for them, keeping
  the highest dice, which averages about the same.
- **Getting an attack**: five dice; after each throw at least one die is set aside and the rest thrown again, or the
  player stops and the five dice count as they lie. `canKeep()`: at least one die of the current throw, and not all —
  keeping them all is stopping. A single die thrown leaves no choice: `throwDice()` stops the aim itself. Hence at
  most five throws.
- `outcomeOf(total)`: under 11 an attack of 11 − total, over 24 one of total − 24 (1 to 6); exactly 11 or 24 a
  **regeneration** (one die of HP, no cap above 25); **12 to 23 always loses** the distance to the nearer of 11 and 24
  — the article's text and its two examples. Its « synthèse » makes 12–17 *gain* HP; the owner read that as a typo.
- **Attacking**: the target is chosen first — among two or more opponents; a single one is attacked without asking,
  and with none (alone and dying) the attack is lost. Five dice; those showing the attack's value are set aside and
  the rest thrown again until a throw shows none; five set aside are all thrown again (`S.folded`). Damage = value ×
  dice set aside, no cap. The article's "forget to name your target and the attack turns against you" can't happen.
- **Dying**: below 0 HP (0 is fine) a player is *à l'agonie*; their next turn is a **last chance** (`S.lastChance`,
  set by `beginTurn()`): a regeneration back to 0 or more brings them back (`p.revived`); anything else and they die
  at the end of that turn — an attack then is a **suicide attack**, played before dying. Below −6 no regeneration is
  enough. **Deaths happen only in `endTurn()`, for the player whose turn it was**: an attack never kills outright, so
  a player knocked to −30 still plays their suicide attack. A dying player can be attacked; a dead one can't, and is
  skipped.
- **The end**: the game stops when at most one player is alive and nobody is dying. The dying always play their last
  turn first, so the last two can take each other down: no winner (`S.winner = -1`), about one game in twenty.
- The first player rotates from one game to the next. Once the human is dead the game goes on without them, and
  `wait()` halves every delay.

### Flow

`S.phase`: `roll` (five dice to throw) → `keep` (a throw to sort: the human clicks dice into `S.sel`, the AI shows
`S.plan` for `KEEP_MS`) → … → `stopAim()`, which sets `S.aim` and goes to `target`, or straight into `attack`, `regen`
or `miss` — three async functions that play out with `wait()`, check `S.epoch` and their phase after every `await`,
and call `endTurn()`.

**Pacing** — the owner found the AI too quick to follow, so every step of its turn stays on screen long enough to
read, and the steps that used to be skipped are shown: the throw (`ROLL_MS`, its 0.45 s animation included), the
dice it keeps (`KEEP_MS`), then those dice **moving aside** before the rethrow (`S.moving`, `MOVE_MS`: in the tray,
the places to rethrow empty, the gauge lighting what the rethrow can give — kept dice and new ones used to swap in a
single frame), **its stop** (`S.plan = "stop"`, `STOP_MS`: « Nora s'arrête sur 8 : une attaque aux 3 », its dice
still on the table — the stop used to jump straight to the outcome), then **the outcome announced** before it plays
out (`issueWait()`: `ISSUE_MS` for the AI — « ⚔ Nora attaque Elias aux 3 » with the target ringed before the first
attack throw, « ✚ régénération » before its die), each attack throw (`HIT_MS`), its hits moving aside the same way
(`MOVE_MS`, every attack), the result (`RESULT_MS`). `S.moving` is display only: `doKeep` and `throwAttack` still
keep and throw in one step. A stop on the **last die** is nobody's decision, so `stopAim()` marks it `S.aim.last`
and the next step says « Dernier dé, total N : … » — the AI's target choice waits `STOP_MS` instead of `THINK_MS`,
and so does the human's announce, since that die hasn't been seen yet (a human who chose to stop waits `THINK_MS`).
The outcome and its result are written **on the table**, not only in the status line far below the dice: the line
under the gauge turns into a coloured pill (`.verdict`: gold attack, green regeneration, red miss or damage), and
during the result the HP change shows on the player it hit (`delta()`, `.delta`: « −9 » on the target's panel, or
beside « Toi »). The suite records every delay of a whole AI turn with what the screen shows during it. The cost is
game length (see below).

`beginTurn()` is the only place a turn starts; `nextTurn()` skips the dead and counts a round
each time it passes `S.starter`, dead or not. `throwAttack(v)` is one attack throw: the previous throw's hits go aside
first, so they stay lit on the table until the next throw.

The suite checks every aim throw, every keep, every aim total against an independent scale and every attack throw;
then, at `endTurn()`, that each player's HP changed by exactly what the turn meant (the die of a regeneration, the
loss of a miss, value × hits on the target only), that nobody but the current player died and only if they had
started the turn dying, and that the game ends exactly when it should.

**Termination**: no `TURN_CAP`. Every turn has a chance of a miss or a hit, while a regeneration gives back 3.5 HP
on average and only comes on 29 % of a sharp's turns: HP drain away. Four sharps take 27 rounds a game, nine in ten
under 44, worst 89 in 500 — about **13.5 minutes** on screen at the AI's pace (`stall` sums the delays), nine in ten
under 22.1. The pacing came in three passes, the owner asking for more each time, measured each time: 7.7 min (nine
in ten under 11.7) before it; 9.6 with only the stop, the target, slower attack throws and a longer result; 10.3 with
the kept dice shown 1 s; 12.6 with the dice moving aside and every throw read 1 s; 13.5 with the outcome announced
1.6 s and the result held 2.6 s. Re-run `stall` after touching a delay.

### Opponent AI

`keep(p, seat) -> { keep: uids | null }` (null: stop) and `target(p, seat, v) -> seat`, sanitised by `decide()` and
`chooseTarget()`. **Nothing is hidden at Killer**, so the suite's anti-cheat check is 5000's purity check: during
every policy call the state must not change and `Math.random` must not be called.

- `simple` (bench baseline): the article's own strategy. On the first throw it aims low or high by comparing its 1s
  and 6s (then 2s and 5s, then 3s and 4s); then it keeps every 1 (or 6), else its single lowest (highest) die, and
  never stops early. It attacks the living opponent with the fewest HP.
- `sharp` ("Redoutable") computes. `THROWS[n]` holds every throw of n dice as a multiset, with every (count, sum) it
  can keep; `valueTable(U)` is a dynamic programme over (sum set aside, dice to throw) giving the value of each keep
  played optimally after, `U[t]` being what ending on total t is worth (`utilities()`): own HP one for one; below 0,
  `worth()` charges the death (`AI.death`) discounted by the chance to come back — `P_REGEN` (40.5 %, the best odds of
  an exact 11 or 24, computed by the same programme) times the odds of a big enough die; an attack is worth what it
  takes, on average over the dice it hits (`COUNT`, 1.36 dice on average), from the best target, times `AI.hit` while
  more than one opponent is left. Target: the one the attack harms most, death included, so it finishes players near
  0; on exact ties the strongest, then the next in turn order. Tables are cached by `U`, which doesn't change within
  a turn.

```
node tests/killer-bench.js 2000                  # 1 redoutable contre 3 tranquilles
node tests/killer-bench.js sweep 2000 "hit 0.5"  # réglages de l'objet AI (tous sans 4e argument)
node tests/killer-bench.js face 2000             # chaque réglage contre le livré, 2 redoutables contre 2
node tests/killer-bench.js stall 500             # 4 redoutables : durée des parties, en tours et en minutes
```

Reference points at the shipped settings, 2000 games against three `simple` (25 % baseline): **48.8 % wins** (48.4
and 49.0 in two earlier runs), dead at round 14.3 against 11.6, 17 rounds a game, 5.8 % with no winner. Per 100 turns
it makes 47 attacks, 29 regenerations and 25 misses, against `simple`'s 54, 13 and 33: it deals less damage a turn
(1.84 against 2.03) and lives longer. **Sparing your own HP is the strength**: `hit` 0.5 makes 45.5 % and loses
45.3 % to 50.8 % two against two; `hit 1` 41 %, with shorter games (21.6 rounds). `hit 0.15` may gain 2–3 points
(51.6 %, and 48.8 % to 47.0 % two against two, within the noise) but makes games 20 % longer (30.5 rounds, 8.9
minutes): not taken. `death` 15 or 60 and `back` 0 or 8 change nothing; an extra cost per HP under 8 or 12 (being
low draws attacks) gained 1–2.6 points, within the noise, and was dropped. Judge at 2000 games, on both benches: 800
games once gave the same setting 48.4 % and 56.3 %.

**The pitfall that bit here was in the bench.** With `seats[i % 4] = "sharp"` and the first player rotating by
`S.games++ % 4`, the sharp *started every game* — the first sweeps credited it with 48–56 % partly on that advantage.
The sharp now rotates relative to the first player (`seats[(S.games + i) % 4]`); `face` alternates who starts the same
way.

### Rendering and layout

The shared layout (see *Shared layout*) with dice for cards, the same CSS dice as 5000. The table (`#board`) is, top to
bottom: the dice set aside (small; during an attack, the hits, with a « N touchés » chip once five have been thrown
again), the current throw — clickable `.pick` dice for the human, `.sel` lifted, `.hit` ringed in red during an
attack, `.dead` once it is over; a clickable die is an *enabled* `<button>`, so the shared `button:hover` would paint
it the dark button colour (it did, pips unreadable): `.die:hover:not(:disabled)` puts its face back (`--face`) —,
the **gauge** of totals 5 to 30 (`#gauge`, built once: attacks gold, darker toward
the attack at 6, 11 and 24 green, misses red, deeper toward −6), and a line saying what the current total gives.
The gauge circles the total you would stop on, and once dice are chosen it dims what the throw can no longer reach.
`--die` sizes on the table in `cqh`/`cqw` (1.5 dice + 108 px high, 6 dice wide). Opponents show their HP, a gauge
(green, gold under 13, red under 7, empty when dying), « à l'agonie », « ☠ mort », « revenu », and a bubble with their
last turn; `.target` makes them pulse and clickable when you choose a target, `.aimed` rings the one being attacked
(« Toi » turns red when it is you). `#actions` always holds « Lancer / Relancer » and « Arrêter sur N » — kept short
so it never wraps on a phone, the outcome being written just above — and one button per target when choosing, so
its height never moves. The `fit.js` sweep fits at every size, the fullest tray (five hits thrown again plus four
more) included.

## Architecture — artillerie.html

### Rules as implemented

A genre (the artillery duel), not a game with a source: every rule is the owner's choice or a reading agreed with
them, all stated in the rules panel. The owner's choices: a **duel** (you against one computer tank, « 1 contre 1
c'est bien »), **3 winning rounds**, a wind that **drifts after every shot**, the computer aiming **like a very good
player** (it computes, but misjudges first and corrects from its impacts, and its hand trembles), **weapons and
movement** both.

- **The world** is `W` = 1000 units wide (1 unit = 1 m in the texts), y up; the screen is only a view. `fitCanvas()`
  gives the canvas the table's whole height and the width that shows the whole terrain with at least `VIEW_MIN` (500)
  of world height: lots of sky on a portrait phone, bands on a short laptop. Physics never sees a pixel.
- **The terrain** (`makeGround`): four sine waves of random height and phase, sometimes a hill in the middle,
  clamped to 40–460, then a flat pad under each tank. The tanks are placed in their third (x 70–260 and 740–930).
- **A shot**: angle 0–180 (0 right, 90 up), power 1–100 → speed `power / 100 × VMAX` (760), gravity `G` 400, the wind
  a horizontal acceleration of `WIND_ACC` (6) per notch, semi-implicit Euler at `DT` 1/120 s. A shell explodes at its
  first contact with the ground or a tank — a circle of `TANK_R` 15 centred `TANK_H` 10 above the tank's ground
  point, the shooter's own ignored until the shell has left it; out by a side it is lost; above the view it goes on
  (an arrow at the top shows it). A barrel whose tip is in the ground explodes at once: shooting low into a wall hurts.
- **Weapons**, counted again each round: the obus (unlimited, crater 30, radius 44, 30 HP at contact), the gros obus
  (2: 56, 72, 55), the grappe (1: at its first contact it bursts into five bombs thrown the same way every time —
  deterministic, so predictable — each crater 20, radius 30, 15 HP). Damage is full when the blast touches the tank's
  circle and falls linearly to 0 at the radius; **the shooter can hurt itself**.
- **Craters** (`dig`): a lens whose half-height is `CRATER_DEPTH` (0.55) × r at the centre and 0 at the edge; the
  earth it covers disappears and the earth above it comes down by as much, so the ground only ever goes down, never
  below `FLOOR`. A lens, not a circle: a circle's rim is vertical, a tank in a crater could never drive out; a lens on
  flat ground slopes 1.1 at most, under `MAX_SLOPE`. Steeper steps still happen where craters overlap.
- **Falls**: once all the shot's explosions are applied, each tank settles on the ground under its centre; beyond
  `FALL_FREE` (6 m) it loses `FALL_DMG` (0.4) HP per metre.
- **Driving**: before shooting, any number of presses of `STEP` 25 m while fuel lasts (`FUEL` 200 m a round). `reach()`
  stops at a metre-to-metre step steeper than `MAX_SLOPE` (1.2), 20 m from an edge, 40 m from the other tank.
- **The wind**: an integer from −10 to 10, drawn within ±6 at the start of a round, then `drift()` after every shot:
  −2 to +2, 0 or ±1 most of the time.
- **A round** ends when a tank is at 0 HP or less. If one shot destroys both, the round is void and replayed (the
  counter goes on, so the first shooter alternates as usual). `SHOT_CAP` (80 shots) voids a round too — a guarantee
  the benches never reach. The first shooter alternates by round, you first; 3 rounds won take the game.

### Flow

`S.phase`: `aim` (your turn: drive, choose the weapon, aim, fire) → `move` while a tank rolls → `fly` → `boom` →
`result` → the next turn; `ai` while the computer thinks and shows its aim; `over` at the end of a round (the sheet
waits `END_MS`). `beginTurn()` is the only place a turn starts. `fire(seat)` computes the whole shot at once with
`simulate()` (flights and explosions, timestamped, without touching the state), then plays it: each explosion at its
hour through `applyBlast()` (damage, then `dig`), the falls, the history entry (`S.history`, public: where it landed,
how near, what each tank lost), the verdict in the status, and `afterShot()` (a destroyed tank ends the round,
otherwise the wind drifts and the turn passes). `outcome(sim)` predicts exactly what `fire` will do, on a copy of the
ground: the suite checks, shot by shot, that the damage and the terrain left are the prediction. The canvas is redrawn
every frame from the state (`frame()`/`draw()`): a flight by its elapsed time × `TIME_SCALE`, a tank that rolls, falls
or swings its barrel by `p.drive`/`p.fall`/`p.swing`. `render()` only writes the DOM: panels, status, commands.

The commands are always all there (« ◀ » « ▶ », the weapon, angle and power with − and +, « Feu ! »), disabled outside
your turn, so the table never resizes. The drag aims from anywhere on the terrain: its direction is the shot's, its
length the power (full at 0.42 of the field's smaller side); downward, the barrel stays horizontal; under 8 px it is a
tap and aims nothing. Keyboard: arrows, Shift for 5 notches, Space or Enter to fire.

### Opponent AI

`move(p, seat) -> presses` (signed) and `shot(p, seat) -> { weapon, angle, power }`, sanitised by `decideMove`/
`decideShot`. **Nothing is hidden**, so the suite's anti-cheat check is 5000's purity check — no state change, no
`Math.random` during a policy call — plus one thing: no policy reads `p.err`, the computer's own misjudgment (a
counting `Proxy` during every call).

**The eye is the difficulty, and it lives in the engine.** With the terrain, the wind and the physics public, the
simulation gives the exact shot, so a policy that only computed would hit every time. The engine draws, through
`jitter()`, an error of judgment `p.err` at the start of a round (`AI.eyePower` of the power, `AI.eyeAngle` degrees),
shrinks it by `AI.learn` after each of the computer's shots (it corrects from its impact), draws it fresh when it
drives (`resetEye`: no more references), blurs it by `AI.moved` × a first shot's error when *you* drive, and adds a
hand tremble (`AI.handPower`, `AI.handAngle`) to every shot (`handOf`). Both policies have the same eye: the bench
compares how they aim and choose, not how they see.

- `simple` (bench baseline) brackets: 55° toward the other tank, the first power from the range on flat ground without
  wind; then, among its shots from this place on the tank at its place, the strongest that fell short and the weakest
  that fell long, and the middle of the two; with only one side, the last power corrected by the ratio of distances
  (20 % at most), or 15 % for a lost shell; a hit is repeated. Bracketed within one notch without hitting — the tank
  hides behind a hill — it lobs at 72°. The gros obus once it landed within 50 m, never the grappe, never drives.
- `sharp` (« Redoutable ») simulates. For each elevation from 15° to 80° (5° steps, then ±2.5° around the best),
  `aimPower()` finds the power that lands the obus on the other tank (a scan of the power, then a bisection on the
  sign of the miss); `expectShot()` then scores that shot over nine offsets of what its hand and eye may do (`OFFSETS`
  × the error expected after `p.since` shots — knowledge of itself, not `p.err`): HP taken, the fall included, its
  own counted against it (`AI.self`), a kill as a bonus (`AI.kill`), its own death as a cost (`AI.death`). It keeps
  the surest elevation, then the weapon that pays most over those nine shots minus what keeping it is worth
  (`AI.spendBig`, `AI.spendCluster`). It **rolls** (`move`) when the other's last shot fell within `AI.dodge`
  (60 m) of it and it hasn't moved since: `AI.steps` (2) presses away from the impact, fuel allowing — trading its
  own references for blurring the other's aim.

**The pitfalls that bit here.** The first eye (`eyePower` 0.06) hit with **six first shots in ten** — the promise was
« rarely »: a blast covers ±60 m around a tank, about ±4 % of the power at 600 m. And once the eye was wider, the AI
fired **both gros obus on its first two shots** (90 % and 99 % of the time): with a wide error the bigger radius pays
on average, and keeping one was priced 8 HP. Priced 22 — its surplus once in range, about 25 HP — it ranges with
obus and fires the gros obus once close. The simple policy first corrected by the ratio of distances alone, and
looped against a hill: a shell stopped by the hill made it fire far harder, the shell left the terrain, came back on
the hill…, twice up to `SHOT_CAP` in 63 rounds; bracketing and the lob fixed it.

```
node tests/artillerie-bench.js 200          # 1 redoutable contre 1 tranquille
node tests/artillerie-bench.js sweep 100    # réglages de l'objet AI (un 4e argument « dodge 60,learn 0.65 » en choisit)
node tests/artillerie-bench.js face 200     # chaque réglage contre le livré, en duel
node tests/artillerie-bench.js stall 100    # 2 redoutables : durée des manches et des parties
```

Reference points at the shipped settings, 300 games against `simple` (each side shooting first every other game):
**99.0 % wins**, 86.3 % of the rounds. Shot by shot within a round it hits with 17 % of its first shots (4 HP on
average), 37 % of its second and 55 % of its third, and fires the gros obus once in range (1 % of first shots, 46 %
of fourth ones); `simple` hits 26 % of its shots. A decision takes 20–45 ms in Node. Two sharps — the opponent a
player meets: 18.6 shots a round, nine in ten under 30, 53 at most over 150 games (`SHOT_CAP` never reached), 4.1
rounds a game, **8.1 minutes** on screen at the AI's pace (nine in ten under 11). Duels against the shipped settings,
200 games each: **dodging is the strength** — `dodge 0` wins only 26.5 %. It also doubles the length: without it two
sharps play 8-shot rounds, 3.5 minutes a game, since every dodge costs the dodger its references and the other its
aim. `dodge 120` makes 54.5 %, within the noise, not taken (more rolling). Keeping rare weapons cheaper (`spend 8`,
it fires both gros obus at once) makes 42.5 %, dearer (`spend 40`, it hardly fires them) 30.0 %. The eye settings
(`eye`, `learn`, `hand`) are the difficulty: judge them on the shot-by-shot profile (`profile()` in the bench)
against what was promised to the owner, not on a win rate.

### Rendering and layout

The shared layout (see *Shared layout*): `#opponents` holds Nora's panel, `#me` yours — the same panel, the name and
HP, on the right the rounds won (★), the rare weapons left and the fuel, the HP gauge below; a bubble on Nora's panel
tells its last shot, and the HP a shot takes show on the panel it hit (`.delta`). The table is the canvas, the wind a
pill on it. `#actions` is static markup, only updated (`renderActions`); on phones the angle and power go to a second
row, under the thumb. The canvas draws the terrain, the dotted trace of each side's last shot, the tanks (drawn at a
scale of 0.45 at least, readable on a phone), the aim as a dotted line from the barrel — yours, and the computer's
while it shows it —, shells and bombs with their trail, the explosions, and the HP lost rising. The `fit.js` sweep
fits at every size: a 750 × 375 field on a 1366×650 laptop, a field the phone's width and mostly sky on a portrait
phone. The landing page's preview is an inline SVG (`.p-art`), whole in the card; on phones, where the card is taller
than wide, it is scaled up and its sky and earth overflow the drawing, so no seam shows.
