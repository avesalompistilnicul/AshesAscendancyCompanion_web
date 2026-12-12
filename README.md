# Ashes Ascendancy companion

A table-side web app for playing **Ashes Ascendancy**:

- **Modes:** solo or co-op against a Dragonborn (pick difficulty, Phoenixborn and Dragonborn), or player vs player (each player picks a Phoenixborn).
- **Setup tracker:** one step at a time, with the player and Dragonborn setup from the rulebook, filled in for your choices (threat tokens, stamina side, decks, conjurations).
- **Turn flow:** each round's phases (Dragon, Prepare, Player turns, Recovery), guided player turns (main + side action) and a guided Dragonborn turn (status abilities, behaviour roll, attack and reveal rules).
- **Trackers:** wounds for every Phoenixborn and the Dragonborn, threat, ready spell and stamina.
- **Rulebook** pages in the app (plus the PDF), a searchable **glossary**, dice powers, and a log of **games played**.

Plain HTML, CSS and JavaScript with no build step. Open `index.html` through any static web server, for example:

```
python3 -m http.server
```

Game state and history are saved in the browser's local storage.

Art, icons and rules text come from the Ashes Ascendancy Comprehensive Rulebook v1.0 by Plaid Hat Games.
