# Vesper Keep

You are the final boss of a Gothic keep. Hold the throne through 108 raids, spend fallen heroes’ blood on 18 repeatable powers, and defeat the shieldbearer Garran, the healer Iona, and the executioner Vey. Killing all three wins the campaign.

Raids 1–36 cover the Awakening. The Siege begins on raid 37 with shieldbearers and healers. On raid 73 the Last Crusade introduces executioners and unlocks your final form: triple bolt damage for 10 seconds, with a 40-second cooldown. Summoning a raid early accelerates reinforcements for that raid. War Horn ranks permanently shorten spawn intervals.

Two-seed full-combat simulations at the production 16 ms tick took 2h36m–2h38m using first-slot purchases. Prioritizing damage, firing speed and the War Horn and summoning early cleared in 2h01m–2h07m. These timings exclude time in upgrade menus. Defeat preserves your powers, blood and progress through the current raid. The web build saves locally every ten seconds, after actions, and when leaving the page. Reopening the same browser resumes the fight.

## Run on Linux

Install Blood 0.0.26, Clang 16 or newer, and the SDL2 development library (2.0.18 or newer). On Ubuntu 24.04, the development packages are available with `sudo apt install clang libsdl2-dev`. A graphical session is required to see the game window. On Windows with WSL2, run it in a Linux distribution with WSLg enabled.

From the repository root:

```sh
blood run
```

Press Enter or tap to defend. In the browser reliquary, tap a relic to select it, then confirm its blood price using the separate offering button. In the native build, use 1–3 or click the relic. Space or the save row banks your blood. Click or press Enter to rise after defeat. In the native build, R summons reinforcements early, F activates the final form and F8–F10 mark final-party targets.

## Relic combinations

Thorn II and Branch II awaken Briar Chain, allowing a bolt to jump to another enemy. Cinder II and Bell II awaken Ash Vespers, expanding the chapel bell’s radius and tripling its damage. Lantern extends firing range, Vigil increases firing rate, and Stone repairs and reinforces the keep.

## Source and tests

The game simulation lives in `game.blood`. Input and the fixed-step loop live in `loop.blood`. The camera, pixel font, menus, and arena rendering live in `render.blood`. The native entry point and SDL2 declarations are in `main.blood`. SDL2 provides the platform window, input events, and drawing primitives.

```sh
blood check
blood test
```

## Browser version

Render serves the `site/` directory as a static site. The committed WebAssembly module is compiled from the same Blood game, control and rendering sources used by the native build. The browser adapter connects keyboard and pointer events and implements four drawing primitives with Canvas 2D.

After changing Blood source, rebuild with Blood 0.0.26, Clang 19 and wasm-ld 19 on PATH (or set `BLOOD_CC` and `BLOOD_WASM_LD`):

```sh
sh browser/build.sh
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000 and commit the rebuilt `site/arena.wasm` before deploying.
