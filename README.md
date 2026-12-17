# Sniper Duel

A long-rifle duel across a ruined river village. Americans on the west bank, Germans on the east. One hit puts a soldier down. Best of five, first to three. The first playable build is you against the rifles on the far bank: a one-rifle duel, or three rifles a side.

The map is Viremont. The rifle has no famous name. The soldiers are cut on the plate you keep in this browser.

## Run it

From this directory:

```
python3 -m http.server 8080
```

Open `http://localhost:8080`. The page is static files. Modules will not load from a `file://` address.

Solo still works: Duel 1v1 and Team 3v3 against rifles. Online is the same field with other players.

From the main menu, choose **Online**. Create a room and send the code, or join with a code. A link like `?room=ABCD` fills the code and joins. The host picks Duel 1v1 or Team 3v3 and a bank, Americans or Germans. Presence shows who is in the room. The host starts the match. Open posts are filled with rifles, so a host can start alone. Orders, shots, and the score move on a Supabase Realtime channel named `sniper-duel:<room>`. The publishable key in the client is the only key in this repo.

The logic of the rifles, the river, and the other bank can be checked without a browser:

```
node tests/logic.test.js
```

## Handling

| | |
| --- | --- |
| W A S D | Walk |
| Mouse | Look, once the picture has the cursor. Hip and glass have separate sensitivities under The handling |
| Right mouse | Hold the glass |
| Left mouse | Fire. The bolt has to be worked |
| Shift | Hold the breath, while the glass is up |
| Ctrl | Crouch, and again to stand |
| C | Prone, and again to rise |
| Space | Jump |
| R | Reload. Five rounds |
| Esc | Set the rifle down |

Mouse sensitivity, inverted look, and sound live under **The handling**.

## Rounds

A round ends when one bank is entirely down. Each round also keeps a clock. When it runs out, the rifles are pushed off their cover toward the river. If that close ends with both banks still up, the side with more soldiers standing takes the round. A blank round — both banks falling together, or the close ending even — scores nothing. The plate you cut (side, face, helmet, wrap, name) is kept in this browser's local storage and used for your arms, your rifle, and the scoreboard.

## Credits

See `CREDITS.md`.
