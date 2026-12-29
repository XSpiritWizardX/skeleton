# Night Circuit

Download `index.html` and open it in a browser. Press Launch, then use WASD, the arrow keys, or drag on the arena to move. Your weapon aims automatically.

Clear enemies to advance waves. At five kills, choose one of three upgrades. Each subsequent choice costs three more kills. Coil II and Fork II unlock Chain Lightning. Ember II and Pulse II unlock Solar Nova. A merge keeps both component upgrades.

`main.blood` defines progression, damage, and merge rules. Run `blood check` and `blood test --engine vm` to check them. `arena.html` contains the canvas simulation and controls. Run `python3 build.py` after editing either source to rebuild the standalone game.
