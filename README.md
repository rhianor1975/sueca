# Sueca

The Portuguese card game for four, played against the computer: you and Amélia against Rosa and Joaquim.
For Mac, Windows and Linux, and in a browser. In English and Portuguese.

**[Download the app](https://github.com/rhianor1975/sueca/releases/latest)** · [Play from source](#play-from-source) · [The rules](#the-rules)

![A trick in progress on the blue table: the card you may play is lit up](docs/pictures/table.jpg)

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/pictures/wine.jpg" alt="The wine table with green tiles, in Portuguese"><br><b>The wine table, in Portuguese</b></td>
    <td align="center" width="33%"><img src="docs/pictures/hand-won.jpg" alt="The score at the end of a hand"><br><b>The end of a hand</b></td>
    <td align="center" width="33%"><img src="docs/pictures/rules.jpg" alt="The rules, with the cards in order"><br><b>The rules, inside the game</b></td>
  </tr>
</table>

## What is inside

- **Opponents who do not cheat:** the computer players see only their own cards and what has been played.
- **Easy to follow:** the cards you may play light up, and each card shows what it is worth.
- **Two looks:** blue tiles or wine.
- **Sound:** cards on the table and a few plucked strings, with a switch to turn it off.

The match is saved after every card, on your own computer.

## The rules

40 cards, ranked A 7 K J Q 6 5 4 3 2. The first five are worth 11, 10, 4, 3 and 2 points, the others nothing.
Play is counter-clockwise. The dealer's last card sets trump. Follow suit if you can; otherwise play anything.

| Result of a hand | Worth |
|---|---|
| 61 to 90 points | 1 game |
| 91 or more | 2 games |
| All ten tricks (*bandeira*) | the match |
| 60 each | nothing, and the next hand is worth one more game |

The first side to 4 games wins the match.

## Play from source

Open `index.html` in a browser. There is nothing to install, and it works without the internet.

| File | What it does |
|---|---|
| `js/engine.js` | the rules |
| `js/ai.js` | the computer players |
| `js/cards.js`, `js/sound.js` | the cards and the sounds, all made in code |
| `js/text.js` | every word on screen, in both languages |
| `js/game.js` | the table |

The tests need [Node](https://nodejs.org/): `node --test`

## Building the apps

The apps are the same page inside a native window ([Tauri 2](https://tauri.app/)). Rust and Node must be installed.

    cd desktop && npm install
    npm run mac        # Sueca.app
    npm run appimage   # one file for most 64-bit PC distros from 2022 on; needs Docker and a PC with Linux
    npm run windows    # the installer for 64-bit Windows; needs Docker and a PC with Linux

## Licence

MIT ([LICENSE](LICENSE)).
