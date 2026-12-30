# Night Circuit

An endless 2D arena game written in Blood. Steer through a scrolling field of enemies while your weapons fire automatically. Clear a wave to start a larger one. After five kills, the game pauses for your first upgrade. Each subsequent choice costs three additional kills.

## Run on Linux

Install Blood 0.0.26, Clang 16 or newer, and the SDL2 development library (2.0.18 or newer). On Ubuntu 24.04, the development packages are available with `sudo apt install clang libsdl2-dev`. A graphical session is required to see the game window. On Windows with WSL2, run it in a Linux distribution with WSLg enabled.

From the repository root:

```sh
blood run
```

Press Enter or click to launch. Move with WASD, the arrow keys, or click and drag. Use 1, 2, or 3, or click an upgrade to select it. Press Enter to restart after losing your hull. Escape quits.

## Weapon merges

| Components | Result |
| --- | --- |
| Coil II + Fork II | Chain Lightning makes a bolt jump to a nearby second target. |
| Ember II + Pulse II | Solar Nova increases the pulse radius from 88 to 160 units and triples pulse damage. |

Both component upgrades remain active. Thrusters increase movement speed, Capacitor shortens the firing interval, and Hull repairs damage and increases maximum health.

## Source and tests

The game simulation lives in `game.blood`. Input and the fixed-step loop live in `loop.blood`. The camera, pixel font, menus, and arena rendering live in `render.blood`. The native entry point and SDL2 declarations are in `main.blood`. SDL2 provides the platform window, input events, and drawing primitives.

```sh
blood check
blood test
```
