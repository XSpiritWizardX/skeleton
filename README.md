# Vesper Keep

An endless Gothic tower defense game written in Blood. The chapel fires automatically. Kills yield blood, and reaching a kill milestone opens the reliquary. Buy one relic or save your blood. Prices rise with relic rank. Blood resets each run.

## Run on Linux

Install Blood 0.0.26, Clang 16 or newer, and the SDL2 development library (2.0.18 or newer). On Ubuntu 24.04, the development packages are available with `sudo apt install clang libsdl2-dev`. A graphical session is required to see the game window. On Windows with WSL2, run it in a Linux distribution with WSLg enabled.

From the repository root:

```sh
blood run
```

Press Enter or tap to defend. In the browser reliquary, tap a relic to select it, then confirm its blood price using the separate offering button. In the native build, use 1–3 or click the relic. Space or the save row banks your blood. Click or press Enter to restart after defeat.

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
