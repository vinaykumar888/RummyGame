# Rummy Game

Indian Rummy (13 cards) on a card table. Play solo against 3 bots, or share a room code so friends can take over the bot seats. Game runs to 200 points, with a score sheet for every round.

## Run locally
    node server.js
Open http://localhost:3000, click **Create room**, and share the code. Friends on the same Wi-Fi open the address printed in the terminal and click **Join room**.

No `npm install` is needed (zero dependencies).

## Solo only
Open `rummy.html` directly in a browser. Room codes need `node server.js`.

## Public site
The GitHub Actions workflow publishes the game to GitHub Pages at https://vinaykumar888.github.io/RummyGame/.

## Multiplayer rooms
Create a Render web service from this repository at https://dashboard.render.com/blueprint/new?repo=https://github.com/vinaykumar888/RummyGame. The `render.yaml` configures the Node server and enables requests from the GitHub Pages site. Once Render finishes deploying, room codes work from the same public game link.

The free Render service may sleep when idle; its first request can take about a minute to wake it up.
