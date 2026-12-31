# CLEARFIELD · 清场

__A portrait-first mobile roguelite survivor-like: 2-minute stages, infinite stages and infinite level-ups — build a kit, then wipe the screen in one go.__

**English** · [简体中文](README_ZH.md)

Play now: **<https://wenpingan.online:37823/>** (HTTPS, opens straight in a mobile browser; add to Home Screen for a fullscreen app). Mirror: <https://wenpingan.online:37821/qingchang/>

![Gameplay demo](docs/screenshots/demo.gif)

---

> CLEARFIELD is a single-player roguelite arena shooter in the vein of *Vampire Survivors*. There is no win screen, only death; each stage lasts 2:00 and always runs the same beat — warm-up → build-up → 0:33 horde → breather → pressure → pre-encircle → **1:26 encirclement (400 enemies spawn in a ring)** → cleanup — **stage 2 swaps cleanup for a mini-boss duel against "二总" (Boss Erzong), and the next stage only starts the moment he dies** — then the next stage starts immediately, harder. Your only two jobs: keep moving, and use every three-way pick to assemble a kit out of 6 skills, 9 runes, 6 evolutions and fire/ice/bolt elemental reactions.
>
> There is exactly one fun hypothesis to prove: **"within any 5-minute run, the player gets at least one screen clear that they built up themselves."** A "clear" is therefore not a VFX — it is a judged event, written to the result screen.

## ✨ Highlights

- __🧩 Four layers of kit, not just upgrades__ — 6 **skills** (active, up to 4 slots, Lv1–5, level 3 changes behaviour), 9 **runes** (rule-bending passives, stackable), 6 **evolutions** (max skill + its rune → gold evolution card that rewrites the skill), 3 **elemental reactions** (fire / ice / bolt). No growth line is just "+damage".
- __❄️🔥⚡ Reactions you can actually trigger__ — put two elements on the same enemy: **Melt** (ice+fire, 240% single + splash), **Overload** (fire+bolt, 160% AoE + knockback), **Superconduct** (ice+bolt, 80% AoE + 3s vulnerability). Reaction text is enlarged, with a white flash and slow-mo, and counted on the result screen.
- __✨ A clear is a judged event__ — kills-per-window plus peak on-screen count, in three tiers (big / local / loose). When it fires: white flash, 0.28s slow-mo, camera shake. To clear the screen you must first herd the crowd, then let go.
- __⏱️ 2:00 stages, endless stages, endless levels__ — each stage scales HP ×1.52^(n−1), damage +22%, speed +8% (cap 2.05×), density +30%; the XP curve `ceil(14 × 1.17^lv)` never caps.
- __👹 The roster changes per stage__ — stage 1: grunt / fast / tank; from stage 2: **splitter** (splits into two shards on death); from stage 3: **spitter** (keeps distance, strafes, spits darts); the table caps at stage 4 and scales by numbers afterwards.
- __📱 Portrait first, landscape still works__ — portrait uses a 1000×1600 field with a follow camera, landscape keeps the 1600×1000 full-map view (same area, so spawn rates / thresholds / scaling are identical). Hold anywhere on screen to drag a virtual joystick; HUD, card pick and result screens all reflow for portrait.
- __⏩ In-run speed ×1 / ×2 / ×3__ — the top-right speed button cycles ×1 → ×2 → ×3 (or press `F`), and the pause panel lets you pick any tier directly. It only compresses game time (spawns, cooldowns and stage pacing all scale together) without touching any ratio, and resets to ×1 on every new run.
- __👤 Stage-2 mini-boss "二总": a real-photo cut-out sprite__ — at 1:45 the arena is cleared for him: chase → **0.85s locked-direction charge telegraph** → **pink radial bullet volley** (14 orbs, 20 below half HP); under 50% he enrages (faster, shorter cooldowns); knockback / pull at 12%, chill halved, freeze ×0.35. The stage clock freezes at 3:59 until he dies: killing him heals 30% max HP, drops 20 shards and rolls straight into stage 3. The portrait is a real photo, AI-deblurred and cut out, encoded as a 424×520 WebP, and lives in a local `boss_face.js` (gitignored, not in the public repo). He is drawn at boss scale (hit radius 50→58, drawn height 165→244 world units), and below half HP his sprite switches to a second "enraged" cut-out (551×520 WebP).
- __🏆 Local leaderboard: top 3 get to sign it__ — a TOP 10 sorted by survival time (kills break ties). __The leaderboard sits at the very top of the start screen__, with the title and the "开始游戏 / 游戏规则" buttons below it; the how-to-play notes now live on their own "游戏规则" page that opens only when you tap it (Space / Enter / Esc on that page just go back and never start a run). The result screen shows the board too. If the run lands in the top 3, the result screen opens with a name field: type a name and tap "留名" or press Enter to enter the board (up to 12 characters, blank becomes "无名英雄", the last name is remembered and pre-selected). The board lives in this browser's localStorage and is never uploaded; if you skip saving and hit "play again / back to start", the run is still recorded from the input (or the default name) so no top-3 score is lost.
- __🧱 One file, zero dependencies, zero build__ — the whole game is `index.html` (~133 KB), Canvas 2D + vanilla JS, no runtime assets; ships a manifest and home-screen icons so it can be added to the Home Screen. The 二总 portrait is loaded from a local `boss_face.js` (~53 KB, gitignored, not in the public repo; a procedural silhouette is shown when it is missing) — the live site loads it just like the local build.

## 🕹️ How to play

| Platform | Controls |
|---|---|
| Mobile portrait | **Hold anywhere and drag** = virtual joystick; tap a card to pick; top-right `×1` cycles speed (×2 / ×3); `❚❚` = pause; tap "Revive" after going down |
| Desktop | `WASD` / arrows to move; `1 / 2 / 3` or click to pick a card; `F` cycles speed (×1 → ×2 → ×3); `R` revive; `P` / `Esc` pause; `Space` play again |

A run: 4 grunts at the start → collect green shards to level up → pick one of three (new skill / skill upgrade / crossbow / rune / evolution) → every 2 upgrades unlock one more skill slot (max 4) → 0:33 horde, 1:26 encirclement → **stage 2 at 1:45: the 二总 boss fight (clock holds at 3:59, kill him to enter stage 3)** → one revive per run (60% HP, shoves nearby enemies, 2.6s invulnerability) → game over at 0 HP (finish top 3 on survival time to sign the local leaderboard on the result screen).

Debug parameters (append to URL): `?speed=1..8` fast-forward (multiplies with the in-run speed), `?god=1` ignore damage (for watching VFX / profiling only, not a real difficulty mode).

## 🖼️ Screenshots

The GIF on top covers 1:24–1:31: encirclement warning → 400 spawn in a ring → screen clear → evolution notice. Everything below is from real runs (mobile portrait 390×844, dpr 2; desktop landscape 1280×800).

| Title screen | First 20 seconds | Pick-3 · gold evolution card |
| --- | --- | --- |
| ![Start](docs/screenshots/01-start.png) | ![Early](docs/screenshots/02-early.png) | ![Evolution](docs/screenshots/05-evolution.png) |

| Reaction "Melt" | Encirclement warning (1:25) | 1:26 encirclement · 400 in a ring |
| --- | --- | --- |
| ![Melt](docs/screenshots/03-reaction.png) | ![Warning](docs/screenshots/06-surge-warn.png) | ![Surge](docs/screenshots/06-surge.png) |

| Screen-clear flash | 0.3s after the clear (slow-mo) | Stage 2 (purple field, splitters arrive) |
| --- | --- | --- |
| ![Clear flash](docs/screenshots/07-bigclear.png) | ![After clear](docs/screenshots/07-bigclear-b.png) | ![Stage 2](docs/screenshots/08-stage2.png) |

| Result (top) | Result (bottom · build / runes / reactions / evolution) | Desktop landscape (1:40 encirclement · full-map view) |
| --- | --- | --- |
| ![Result](docs/screenshots/09-result.png) | ![Result bottom](docs/screenshots/10-result-bottom.png) | ![Desktop](docs/screenshots/13-desktop-surge.png) |

> The 二总 boss screenshots contain a real person's portrait and are not published in this repo; the repo build shows a procedural silhouette instead.

## 🌀 Core loop

- **Moment to moment (0–30s):** move → kill with the crossbow → shards magnetise (far shards fly back after 1.2s) → level up. Targets written into the result screen: first kill ≤ 8s, first pickup ≤ 15s, first-offer dwell ≤ 6s.
- **Per stage (2:00):** build-up → 0:33 horde (66 in a ring) → 1:26 encirclement (400 in a ring, cap 700) → cleanup & pick up shards → next stage. Tension comes from "herd, then release"; the window where a clear is possible is 1:26–1:45.
- **Long term (hours):** endless stages × per-stage scaling + uncapped levels. Surviving 1:30 longer is one more round of build growth. "Which stage did you die on" is the only score.

## 🧩 Systems

### Skills (6, max 4 slots, Lv1–5, behaviour changes at Lv3)

| Skill | Element | Behaviour (Lv1 → Lv5) | Evolution (max + rune) |
| --- | --- | --- | --- |
| Orbiting blades | Physical | 2 blades orbit you → 6 → throw a blade every 1.4s → bigger & harder → +30% spin, **blades shatter enemy projectiles** | **Blade Wheel** (Sharp): 8 permanent blades, ring of flying blades every 1.2s, also shatters projectiles |
| Lightning | Bolt | Strike densest spot every 2.4s (160%) + Shock → chain +2, 1.5s field → chain +5 | **Thunderstorm** (Conduct): 3 strikes at once, fields link into a 3s grid |
| Frost ring | Ice | Full-screen ring (covers the whole viewport): 25% slow, 2 stacks freeze 0.8s → freeze 1.0s / 1.2s, 2.2s cooldown, frozen enemies take +30% | **Absolute Zero** (Break Ice): frozen enemies shatter into shards that chain-freeze |
| Ember | Fire | Moving leaves a burning trail (+1 burn, 35% per 0.42s) → standing still 0.6s self-ignites a fire ring → burning kills explode | **Inferno** (Burnheart): wider trail, maxed burn stacks detonate instantly |
| Boomerang blade | Physical | Throw a returning blade every 2.6s (hits on the way out and back) → 3 blades → return pulls enemies in → kills cut cooldown | **Thousand Blades** (Rapid): 5 blades, return always crits (×2), cooldown −30% |
| Meteor | Fire | Mark the densest spot every 4.2s, impact after 0.6s (r 120, 220%) → 2 meteors → burning ground | **Skyfall** (Charged Core): full charge calls 3 meteors, cooldown −25% |

If a skill hits Lv5 without its evolution rune, the next pick-3 **guarantees** that rune card (labelled "evolution key"); once the pair is complete, the evolution card is **guaranteed** in the next offer.

### Runes (9, stackable)

| Rune | Effect per stack | Cap |
| --- | --- | --- |
| Sharp | +20% power (damage base for all skills) | none |
| Rapid | −8% cooldown for all skills | none |
| Break Ice | +30% damage vs slowed / frozen | 3 |
| Burnheart | +1 max burn stack; each stack = +5% damage taken | 3 |
| Conduct | Lightning chains to +1 extra target | 3 |
| Charged Core | Kills charge a meter; at 100% release an Overload Nova (r 280, 180%) | 3 |
| Storm | Picking up a shard discharges 60% within 80 radius | 3 |
| Gale | +12% move speed, +15% damage while moving | 3 |
| Ward | +25 max HP, +0.2s invulnerability after a hit | none |

### Elemental reactions (3)

| Reaction | Trigger | Effect |
| --- | --- | --- |
| Melt | Fire + Ice | 240% single target + 70% splash in r 95; consumes burn & chill |
| Overload | Fire + Bolt | 160% in r 110 + knockback 26; one shock jump |
| Superconduct | Ice + Bolt | 80% in r 100 + 3s vulnerability (+25% damage taken) |

Statuses: **Shock** (on hit, jumps 50% to 2 neighbours for 2.6s), **Burn** (7% power × stacks every 0.5s, 3 stacks by default), **Chill / Freeze** (2 stacks freeze 0.8–1.4s; frozen enemies stop moving).

### Main weapon: Hunting crossbow (Lv1–6, Lv6 becomes a laser)

Auto-aims the nearest enemy; base shot interval 0.40s (scaled by the Rapid rune's cooldown reduction); multiple bolts fan out at a tight 0.07 rad so they converge on the same target.

Single → twin shot (+5% damage) → pierce 1 (damage up) → longbow blast (+120 range, +15% bolt speed, r 80 explosion at 70% damage) → triple piercing blast (triple shot, pierce +2, r 110 explosions at 100% damage) → **laser** (Lv6): stops firing bolts and instead locks the nearest enemy with a continuous beam that instantly pierces every enemy on the line (26× power per second, ticked every 0.08s and scaled by Rapid's cooldown reduction; ~45% higher single-target DPS than the Lv5 triple blast, and keeps the 25% chain explosion on kill).

## ⏱️ Stage pacing (120 seconds per stage, looping)

| Stage time | Phase | What happens |
| --- | --- | --- |
| 0:00–0:11 | Warm-up | ~3.2 spawns/s, enemies from the first second |
| 0:11–0:33 | Build-up | density rises, first upgrades cluster here |
| **0:33** | Horde | 66 enemies spawn in a ring + warning banner |
| 0:47–0:57 | Breather | drops to ~2.7/s, sets up the next push |
| 0:57–1:16 | Pressure | mixed roster |
| 1:16–1:26 | Pre-encircle | density ramps fast |
| **1:26–1:45** | **Encirclement** | 400 enemies in a ring, on-screen cap 700 |
| 1:45–2:00 | Cleanup | spawning stops, clear leftovers & collect shards; **stage 2 swaps this for the 二总 boss fight** |

- Scripted bursts: 0:01 (4), 0:22 (wedge of 12), 0:33 (ring of 66), 1:26 (ring of 400).
- Stage-2 mini-boss: enters at 1:45 and clears the arena (leftover mobs and bullets leave, no kills / shards) → chases at 66 → 0.85s locked-direction telegraph, then a 470-speed charge for 0.55s (ends on walls / after 0.55s, 0.7s recovery) → 0.7s wind-up then a 14-orb radial volley (235 speed, 16 dmg) → at 50% HP: speed 84, charge CD 3.2→2.2s, volley CD 5.6→4.2s with 20 orbs. HP 3600 `[PLACEHOLDER]`; knockback ×0.12, chill halved, freeze ×0.35. Clock holds at 3:59 until the kill; on death he heals you 30%, drops 20 shards, clears bullets and starts stage 3 immediately.
- Clear judgement: **big** = ≥180 kills in 3s with peak ≥280 on screen; **local** = ≥60 in 2s with peak ≥100; **loose** = ≥300 in 6s with peak ≥150. Big/local fire the flash and slow-mo.
- Monsters: grunt, fast, tank (slow, 14 dmg), splitter (splits into two shards on death, from stage 2), spitter (>300 chases, within 300 strafes, spits a 250-speed dart every 2.8s, from stage 3).
- Per-stage scaling: HP ×1.52^(n−1), damage +22%, speed +8% (cap 2.05×), density +30%.

## ⚙️ Tech stack

| Layer | Choice |
| --- | --- |
| Rendering | **Single-file HTML5 Canvas 2D** (`index.html`), vanilla JS, no framework, no build, no external assets |
| Space | Portrait 1000×1600 / landscape 1600×1000 world coords, scaled to fit; portrait follow camera (lerped, clamped), `dpr` capped at 2 |
| Art | Procedural (hero, 5 monster types, 6 skill effects, telegraphs, particles / floaters / rings); simplified LOD when >240 enemies; the mini-boss uses real-photo cut-outs (424×520 normal + 551×520 enraged WebP) from a local `boss_face.js` (~53 KB, not in the public repo; repo build falls back to a procedural silhouette) plus procedural effects |
| Input | Touch: pointer-event virtual joystick anywhere on screen; keyboard WASD / arrows / digits; identical on both ends |
| Data | Every number is a constant table at the top of `index.html` (`SKILLS` / `RUNES` / `MAIN` / `PHASES` / `STAGE_ROSTER` / `STAGE_MUL`); no save file, no network |
| Deploy | Static single page: Python stdlib `ThreadingHTTPServer` + TLS (`deploy/serve.py`), managed by systemd |
| Verification | Headless Chrome + Playwright (`dev/`): score runs, real keyboard & mouse, touch events, button flow, layout sizes, live-URL mobile simulation |

## 🚀 Run locally

```bash
# Option 1: just open index.html (Chrome / Edge / Safari)
# Option 2: serve it and open from a phone on the same Wi-Fi
python -m http.server 8000        # http://<your-ip>:8000
```

No dependencies or build step. Scripts under `dev/` are for tuning and regression only (`cd dev && npm i`, then e.g. `node run.js dps god 4 300`; details in [docs/开发说明.md](docs/开发说明.md), Chinese).

## 🏗️ Architecture (modules inside the single file)

```
index.html
├─ Data tables      STAGE_LEN / PHASES / BURSTS / STAGE_ROSTER / STAGE_MUL / needFor
│                   EL / MAIN / SKILLS / RUNES / ETYPE
├─ State & telemetry S / player / build{main, sk, rune, evo} / T / PROF
├─ Combat           applyBurn / applyChill / applyShock → reactionMelt / Overload / Super
│                   → damage (Break Ice, vulnerability, Burnheart, Gale multipliers; Shock jumps)
│                   → killEnemy → addEnergy → explodeAt
├─ Skill runtime    updateSkills / updateZones / updateBooms / strikeBolt / spawnMeteorWarn / meteoHit
│                   triggerCore / stormDischarge; pools: zones / booms / bolts / sparks / novaFx / meteorWarns
├─ Drafting         rollOffer (new toys first / guaranteed key card / evolution guaranteed)
│                   cardView / openUpgrade / applyCard / pickCard / renderSkillBar
├─ World & input    syncWorld / resize / virtual joystick / keyboard / spawners
├─ Rendering        tiles / enemies / zones / rings / status / orbit / booms / bolts / sparks / nova / meteors
├─ HUD & screens    updateHUD / showStart / showResult / showRevive / showPause
└─ Test hook        window.__GB = { state, t, hp, kills, build, T, dbg{…}, grant(type,id,n), autopilot(v) }
```

`__GB` is a read-only snapshot plus a few injectors for automated tests (`dbg.spawn / burn / chill / shock / killAll / clear`, `grant`, `autopilot(1|2)`); normal play never touches it.

## 🧪 Verification & known edges

- Every number is **`[PLACEHOLDER]`**: verified via headless Chrome score runs, a real keyboard/mouse end-to-end pass, synthetic touch events and multi-size layout checks — **not yet playtested by a human**.
- Verification scripts live in `dev/`: `run.js` (in-page autopilot scoring), `boss.js` (portrait touch run through the whole 二总 fight: intro → charge / volley telegraphs → enrage → clock held at 4:00 → kill → stage 3 + screenshots), `v09.js` (Lv6 laser line-pierce / measured DPS / orbit Lv5 projectile shatter with Lv4 control), `frost.js` (frost full-screen check / off-screen control / per-level freeze durations), `board.js` (leaderboard: empty board / top-3 name form / Enter to submit / Space inside the input must not restart / auto-record on leaving / no form from 4th place / 10-entry cap / HTML escaping / persistence across reload), `start.js` (start screen rework: leaderboard above the title / rules on a separate page / Space, Enter, Esc on the rules page only go back and never start a run / seeded board visible on the first screen after reload / Enter on the start screen still starts the run), `verify.js` (real keyboard & mouse), `speed.js` (speed button / pause panel / real-time ratio), `btntest.js` (button flow), `mobile_touch.js` / `mobile_sizes.js` (portrait touch + 360×640 / 430×932 / 844×390 layouts), `live_check.js` (live URL mobile simulation), `unit.js` / `unit2.js` (reaction / evolution / nova / meteor unit tests).
- v0.10.1 pass (`dev/start.js`, portrait 390×844, 0 errors): start panel children are `lbBlock → brand → startBtns → fine` with the board above the title; with an empty board the whole page fits in 844 (start button bottom 597); tapping "游戏规则" enters state `rules` and shows the 10 how-to-play items (走位 / 术式 / 主武器 / 搭配 / 升级 / 怪谱 / 速率 / 小 boss / 结算 / 榜单) with no board and no start button, and "返回开始页" returns; Space / Enter / Esc on the rules page all return to `menu` without starting a run; a seeded 3-entry board survives a reload and lists `1 阿伟 2:08 / 2 小陈 1:36 / 3 老周 1:14` on the first screen (board bottom 318, title bottom 419, start button bottom 626); Enter on the start screen starts `play` and `P` opens the pause panel as before; baseline `run.js all god 3 130 portrait`: 0 errors (128s, 1578 kills); `dev/board.js` regression all green.
- v0.10.0 pass (`dev/board.js`, portrait 390×844, 0 errors): empty board shows "还没有记录"; a first run ending at 0:10 gets the name field with badge "第 1 名 · 进榜了", pressing Space inside the input does not restart (state stays `result`), Enter saves "已上榜 · 第 1 名「阿伟」" and the start screen shows the board; against a seeded 20/15/15 board a 0:18 run ranks 2nd and `lbRankOf(10,5,…)` ties resolve to 3rd (kills break ties); names are trimmed, cut at 12 chars, and `<b>`-style tags render as literal text; a 0:05 run on a 4-entry board ranks 5th with no form; an 11th place on a full 10-entry board does not enter; leaving via "play again / back to start" without saving auto-records the input value (blank → default name); board and last name survive a reload; baseline `run.js all god 3 130 portrait`: 0 errors (131s, 1607 kills).
- v0.9.2 pass (`dev/v09.js`, portrait 390×844, 0 errors): main weapon stays a crossbow at Lv1–5 (`mainLaser=false`); one more upgrade to Lv6 flips `mainLaser=true` with 0 bolts; the Lv5 pool offers the "追猎弩 → 激光" card and further grants are capped at 6; an isolated target measured **25.7× power DPS** over 1.2s (nominal 26, after fixing lost-laser-ticks that made the old 60fps rate ~80% of nominal); 3 tanks lined up ahead lost 2 within 0.18s to the beam.
- v0.9.1 pass (`dev/frost.js`, portrait 390×844, 0 errors): with a 722×1089 world-unit viewport and the player at centre, the frost ring measured **677** radius (= farthest corner 653 + 24 margin); enemies on the left/right/bottom screen edges (331 / 514 away) were chilled while enemies in the 4 world corners (~902 away, off-screen) kept `chill=0`; freeze durations Lv1 0.8s / Lv2 1.0s / Lv3 1.2s / Lv5 1.2s (evolution still 1.4s); upgrade cards no longer mention radius.
- v0.9 pass (`dev/v09.js`, portrait 390×844, 0 errors): once the main weapon is laser-ised (8 grants to Lv9 at v0.9; Lv6 since v0.9.2), `mainLaser=true` and bolt count stays 0; 3 tanks lined up ahead lost 2 within 0.18s to the beam piercing through; a single high-HP target measured **26.0× power DPS** over 1.2s (matches the spec; scales with Rapid via `1/cdMul`); orbit Lv5 shattered all 6 enemy orbs placed on its blades within 0.5s (`T.shatter=6`; boss pink volley orbs shatter too) while the Lv4 control kept all 5 orbs (`shatter=0`); baseline `run.js all god 3 130 portrait`: 0 errors (133s, 1610 kills).
- Latest pass (v0.8): `boss.js` at 390×844 touch, 0 errors — enters at 3:45 (`bossBar` at 112–148px vs HUD chips bottom 91px, no overlap; phase label becomes `BOSS · 二总`) → charge / volley / enrage states cycle as designed → kill on the held 4:00 clock after a 21.5s fight → next frame is stage 3 with banner "第 3 关 · 二总退场", HP topped up and 20 shards on the floor; a real-driving `all` build (4 evolutions, 25 upgrades, not god mode) took **20.3s** and survived into stage 3 (150/150 HP); HP was raised from 2600 to 3600 because the same build cleared 2600 in 16.7s and an `orbit` build in 14.4s.
- v0.7 pass: `speed.js` with 0 errors — portrait touch taps cycle `×1 → ×2 → ×3 → ×1`, measured game-time / real-time ratio 1.00 / 2.01 / 3.01 / 1.00, all three tiers selectable in the pause panel (time frozen while paused), "play again" resets speed to ×1, no button overlap on portrait; a portrait ×3 god-mode run reached 186s with peak 440 enemies, big clear at 1:28.6 and 3 evolutions.
- v0.6 baseline: live URL at 390×844 touch simulation — 0 errors, tap start → 409-unit touch drag → first upgrade at 8.3s → autopilot to 1:10 (447 kills, 11 upgrades, 4 skills). Portrait non-god runs died at 104.6 / 202 / 297.3s (stages 1/2/3); big clears at 1:27–1:32 and 3:27–3:32; desktop 1280×800 god-mode 120s run: big clears at 1:28 / 1:31.
- Known environment note: under headless software rendering with a busy machine, frame rate drops to 15–38fps and run survival time becomes noisy — that is the harness, not the portrait logic.
- The big clear currently fires reliably at the 1:26 encirclement for every build (kill counts are capped by spawn supply), so build strength shows up in local clears and reaction counts instead. That is a deliberate open question, not a final design.

## 📁 Layout

```
qingchang/
├─ index.html                 the game (single file, open and play)
├─ manifest.webmanifest       Add to Home Screen: fullscreen, portrait, name
├─ icon-180/192/512.png       home-screen / favicon icons
├─ docs/
│  ├─ 开发说明.md             tuning knobs, deployment, measurements, ops (Chinese)
│  └─ screenshots/            README screenshots + demo.gif
├─ deploy/                    serve.py / qingchang.service / deploy.sh / icon.svg
└─ dev/                       verification scripts (not shipped, node_modules & outputs ignored)
```

## 🧭 Design notes

- **A clear is a judgement, not an ult.** The flash and slow-mo only fire when kill rate *and* on-screen peak both clear the bar, so you must herd first. Trade-off: the 1:26 ring becomes the reliable stage for it, which flattens build differences into local clears (open question, see above).
- **Lv3 changes behaviour, Lv5 turns the volume up.** Pure stat upgrades only make numbers bigger; every skill gains a new behaviour at Lv3 (thrown blades, electric fields, self-ignite, pull, double meteor) and evolutions rewrite the skill entirely.
- **Runes are rule-benders, not "+5 attack".** Each one is also an evolution key and a reaction amplifier (Burnheart ↔ burn ↔ Inferno, Break Ice ↔ freeze ↔ Absolute Zero, Conduct ↔ shock ↔ Thunderstorm).
- **Reactions need two elements on the same enemy.** They only trigger when the second element touches an enemy that already carries the first, pushing you to overlap elements instead of playing them in isolation.
- **Portrait is the primary scene, not a shrunken landscape.** Portrait switches to a 1000×1600 field with a follow camera (instead of scaling 1600×1000 down to 390px wide where monsters are 10px); both orientations share the same area so spawn rates, thresholds and scaling match exactly.
- **The mini-boss is a single-target DPS + dodging exam, not a fatter mob.** Hordes test AoE clearing; nothing tested focus fire. 二总's charge corridor and volley ring bring "read the telegraph, then move" back, and the half-HP enrage forces one more decision (keep pouring damage or dodge first). He is a static cut-out sprite + procedural effects (shadow / glow / telegraph lane / shrinking ring / status rings / HP bar) — no skeletal animation; that is the boundary of a single-file prototype, not the final form.
- **The clock freezes at 4:00 instead of a boss timer.** A timer either kills weak builds or hands them a free pass; freezing the clock means "kill him and the gate opens", and you can grind him down between volleys. The cost is that kiting is theoretically endless, so his chase speed (66) plus the 470-speed charge must always out-threat the player's safe radius.
- **Shards magnetise and fly back after 1.2s.** Kills from ranged skills (meteors, thrown blades) used to drop shards out of reach and break the upgrade cadence; far shards now return on their own, which saved "first pickup ≤ 15s" and ranged builds.
- **All numbers are `[PLACEHOLDER]`.** Tuning knobs are at the top of the file; measurements in [docs/开发说明.md](docs/开发说明.md).

## 📄 License

Personal learning project, published for study and reference; read, run and modify freely. All in-game numbers are `[PLACEHOLDER]` and not yet playtested by a human.
