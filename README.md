# Rummy Game

Indian Rummy (13 cards) on a card table. Play solo against 3 bots, or create a human-only room for 2–6 players. Room games start once every selected seat is filled. Game runs to 200 points, with a score sheet for every round.

## Run locally
    node server.js
Open http://localhost:3000, select the room size, and click **Create room**. Share the code; friends on the same Wi-Fi open the address printed in the terminal and click **Join room**. The room starts when all selected players have joined.

No `npm install` is needed (zero dependencies).

## Solo only
Open `rummy.html` directly in a browser. Room codes need `node server.js`.

## Public site
The GitHub Actions workflow publishes the game to GitHub Pages at https://vinaykumar888.github.io/RummyGame/.

## Multiplayer rooms
Create a Render web service from this repository at https://dashboard.render.com/blueprint/new?repo=https://github.com/vinaykumar888/RummyGame. The `render.yaml` configures the Node server and enables requests from the GitHub Pages site. Once Render finishes deploying, select 2–6 human players when creating a room; games wait until all seats are filled and do not add bots.

The free Render service may sleep when idle; its first request can take about a minute to wake it up.

## Dropping from a round
On your turn, choose **Early drop · +20** before drawing your first card, or **Mid-round drop · +40** after your first draw. A dropped player sits out the rest of that round; the other players continue, and the drop penalty is recorded in the round results.

## Hand scoring
A hand must contain a pure sequence and a second sequence to score only unmatched cards. If either sequence is missing, the full hand is scored (up to 80 points). Printed jokers and wild-rank cards count as zero and are shown as **Joker** in the round results.
