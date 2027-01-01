# Iron Horizon — Combined Arms 🪖

An original single-player browser combined-arms prototype with procedural 3D vehicles, AI aircraft and armor, capture-point battles, radar/RWR, guided missiles, and three nation tech trees. All game art, UI, terrain, and sound are generated locally; there is no backend and no external asset pack.

## Run

No build step or package install is required. Three.js r160 is vendored in `vendor/` under its MIT license.

```bash
cd iron-horizon
python3 -m http.server 8000
```

Open <http://localhost:8000>. You can also serve the repository root and open `/iron-horizon/`; ES modules require HTTP rather than `file://`.

Choose **Combined battle**, **Air battle**, or **Ground battle**, select an unlocked vehicle, and deploy. Click the 3D viewport to capture the mouse. Progress and key bindings are saved in `localStorage`.

## Controls

| Action | Aircraft | Ground vehicle |
| --- | --- | --- |
| Pitch / drive | W/S | W/S |
| Roll / steer | A/D | A/D |
| Rudder | Q/E | — |
| Throttle | Shift/Ctrl | — |
| Mouse | Aim / fly | Traverse turret and elevate gun |
| Primary fire | LMB or Space: guns | LMB or Space: main gun |
| Bombs / rockets | F | — |
| IR missile | R | — |
| Radar missile | T | — |
| Acquire lock / ground mark | L | L marks an aircraft for spotting |
| Radar search/track | Tab | — |
| Flares / chaff | C / X | — |
| Landing gear | G | — |
| Airbrakes / flaps | B / V | — |
| Shell selection | — | 1–5 |
| Field repair | — | E, after 5 seconds without damage |
| Help / pause | H / P | H / P |

Open **Controls & field manual** to remap any binding. Click a binding and press the replacement key.

## Implemented systems

- Arcade-realistic flight with thrust, lift, drag, stall, G-load, flaps, gear, and airbrakes.
- Gun ballistics, bombs, unguided rockets, IR missiles, and radar-guided missiles.
- Radar search/track modes, IFF filtering, target retention, range/bearing/elevation readouts, and a visible radar fan.
- RWR emitter bearings, signal strength, emitter types, radar-lock warnings, launch warnings, and synthesized audio alerts.
- IR seeker cone, range/aspect constraints, lock tone, maneuver limits, flares, chaff, and decoy probability.
- Tank traverse/elevation, reloads, stabilization, module damage, crew/engine/tracks/ammo-rack effects, and limited field repairs.
- AP, APHE, HEAT, HE, and APFSDS penetration model with range falloff, angle effects, and ricochets.
- AI air combat, CAS, tank gunnery, SPAA defense, ground spotting marks, capture points, tickets, score, kill feed, and AI respawns.
- USA, USSR/Russia, and Germany tech trees using **Salvage** and **Doctrine stars**. Player kills award currency.
- LOD models, shared geometry/materials, instanced wheels/track links, entity caps, and capped simulation delta.

## Tank roster

`js/data.js` contains exactly **50 tanks**: 17 USA, 17 USSR/Russia, and 16 Germany. The roster is M4A1 Sherman, M4A3E8 Sherman, M10 Wolverine, M18 Hellcat, M26 Pershing, M46 Patton, M47 Patton, M48 Patton, M60 Patton, M1 Abrams, M1A1 Abrams, M1A2 Abrams, M2 Bradley, M3 Bradley, M1128 Stryker MGS, M551 Sheridan, M50 Ontos; T-34-76, T-34-85, KV-1, IS-2, IS-3, T-54, T-55, T-62, T-64A, T-72A, T-72B3, T-80B, T-80U, T-90A, BMP-1, BMP-2, PT-76B; Panzer III J, Panzer IV F2, Panzer IV H, Panther D, Panther G, Tiger I H1, Tiger II H, Jagdpanzer IV, Jagdpanther, StuG III G, Marder III, Leopard 1, Leopard 1A5, Leopard 2A4, Leopard 2A6, and Maus.

Models are built from original primitives, extrusions, and generated geometry. Hull/turret families cover rounded cast shapes, sloped armor, boxy heavy hulls, casemates, wedge/faceted turrets, interleaved wheels, ERA, smoke launchers, optics, antennas, and other era details. The separate `Sentinel SPAA` support vehicle is not part of the 50-tank roster.

## Project structure

- `index.html`, `styles.css` — original menu, HUD, deployment, tech-tree, and help interfaces.
- `js/data.js` — nations, exact tank roster, aircraft, shells, controls, and tech-tree data.
- `js/models.js` — procedural tank/aircraft/SPAA models, LODs, and instancing.
- `js/systems.js` — radar, RWR, IR seeker logic, missile guidance, math, and synthesized audio.
- `js/ai.js` — aircraft, CAS, armor, and SPAA controllers.
- `js/game.js` — world, input, combat, damage, capture points, progression, and HUD.
- `js/main.js` — entry point; exposes `window.ironHorizon` as an optional integration/debug hook.
- `vendor/` — local Three.js module and license.

## Prototype boundaries

This is a runnable single-player prototype, not a full simulation or multiplayer release. The battlefield uses flat terrain and simplified physics/collision, battles are two-team AI matches with three selectable nations, and multiplayer transport is intentionally left for a later integration. Historical vehicle names identify the procedural subjects; no copyrighted models, logos, artwork, sounds, or brand assets are included.
