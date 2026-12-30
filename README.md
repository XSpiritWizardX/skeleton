# Bonefall

A survivor starts with a worn blade in the middle of a fixed army of **1,000,000 skeletons**. Weapons attack automatically, the bone forge trades kills for permanent upgrade ranks, and you win when the last skeleton falls. The game stores 32 formations of 31,250 skeletons each. Ranks of animated skeletons show the formation fronts and thin as their reserves run out. Combat debits actual survivors and caps rewards on the last hit.

## Play

- Move with WASD, arrow keys, or drag on the battlefield. Space or the Dash button gives a short burst of speed while moving.
- Open the forge with B or the Bone forge button. Combat pauses while shopping. Choose a category, select an upgrade, and confirm its price. The first Iron Edge costs four bones.
- There are 12 upgrades with 16 ranks each. Combine faster swings, multi-target steel, chain lightning, shockwaves and marrow harvesting. Each purchase doubles the next price of that upgrade.
- The browser saves purchases, position and the remaining formation counts on this device. The Bonefall save uses its own storage key.
- The completion clock measures combat time. Time in the forge or with the game closed does not advance it.

## Implementation

Combat, movement, purchasing, rendering instructions and the horde ledger are written in Blood. The browser runs the compiled module in `site/arena.wasm`. Its JavaScript adapter handles input, Canvas 2D, mobile menus, caching Blood-drawn skeleton sprites and local storage. Render publishes `site/` from main.

For the native build, install Blood 0.0.26, Clang 16+ and SDL2 development libraries. Run these commands from the repository root:

```sh
blood check
blood test
blood run
```

In the desktop forge, use up/down to select and Enter to buy. To rebuild the web version, install wasm-ld and run:

```sh
sh browser/build.sh
python3 -m http.server 8000 --directory site
```
