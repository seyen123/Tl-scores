# Game logos

The scoreboard, the office TV board (/tv/) and the corner video caption show `logos/<game>.png` for each game. Games without a file keep the drawn pattern.

| File | Game | Status |
|---|---|---|
| `dota2.png` | Dota 2 | added (red, knocked out) |
| `cs2.png` | Counter-Strike 2 | added (white) |
| `lol.png` | League of Legends | added: League of Legends game logo (gold and cyan kept); the LCS mark is kept in sources as `lcs.jpg` |
| `r6.png` | Rainbow Six Siege | added (white) |
| `val.png` | VALORANT | added: V mark only (red), the wordmark is too small at icon size |
| `sc2.png` | StarCraft II | added (metal finish kept; the baked-in checkerboard background removed) |
| `chess.png` | Chess | added: Chess.com pawn (green kept) |
| `apex.png` | Apex Legends | added: symbol only (white), the wordmark is too small at icon size |
| `hok.png` | Honor of Kings | added: symbol only (gold kept) |
| `mlbb.png` | Mobile Legends: Bang Bang | added: M symbol only (white) |
| `ow.png` | Overwatch | added: dark ring turned white so it shows on navy, orange arc kept |
| `rl.png` | Rocket League | added (colours and light outer border kept) |

Use a transparent PNG, about 512 px on the long side, light or coloured artwork (the screens are dark navy).
The originals are in `assets/logo-sources/`. From the repo root, `python3 assets/logo-sources/make.py` rebuilds every file
(or `... make.py ow rl` for just some): it removes the background, turns dark artwork white, trims and sizes to 512 px.
To swap a logo, replace its original there, run the script, and commit both.
