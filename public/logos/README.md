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
| `mlbb.png`, `rl.png`, `ow.png`, `apex.png`, `hok.png` | Mobile Legends, Rocket League, Overwatch, Apex Legends, Honor of Kings | add when those teams have matches |

Use a transparent PNG, about 512 px on the long side, light or coloured artwork (the screens are dark navy).
The originals are in `assets/logo-sources/`; `python3 assets/logo-sources/make.py` rebuilds these files from them
(removes the background, turns black artwork white, trims).
