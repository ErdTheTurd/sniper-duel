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
| W A S D | Move |
| Mouse | Aim. Click the picture to capture the cursor |
| Left click | Fire. The bolt has to be worked |
| Right click, Shift, or E | Hold the glass. Shift and E are there when a trackpad will not right-click |
| C | Crouch, and again to stand |
| R | Reload. Five rounds |
| Esc | Pause |

Stand still in the glass and the rifle steadies until the breath runs out. Mouse sensitivity, inverted look, and sound live under **Controls**.

## Rounds

A round ends when one bank is entirely down. Each round also keeps a clock. When it runs out, the rifles are pushed off their cover toward the river. If that close ends with both banks still up, the side with more soldiers standing takes the round. A blank round — both banks falling together, or the close ending even — scores nothing. The plate you cut (side, face, helmet, wrap, name) is kept in this browser's local storage and used for your arms, your rifle, and the scoreboard.

## Credits

See `CREDITS.md`.
