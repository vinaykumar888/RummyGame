# Rummy Game

Indian Rummy (13 cards) on a card table. Play solo against 3 bots, or share a room code so friends can take over the bot seats. Game runs to 200 points, with a score sheet for every round.

## Run locally
    node server.js
Open http://localhost:3000, click **Create room**, and share the code. Friends on the same Wi-Fi open the address printed in the terminal and click **Join room**.

No `npm install` is needed (zero dependencies).

## Solo only
Open `rummy.html` directly in a browser. Room codes need `node server.js`.

## Deploy
Room codes need a Node host (GitHub Pages is static and cannot run `server.js`). Render, Railway or Fly.io all work: build command none, start command `node server.js`. The server reads the `PORT` environment variable.
