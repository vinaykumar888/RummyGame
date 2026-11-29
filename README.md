# Rummy Game

Indian Rummy (13 cards) on a card table. Play solo against 3 bots, or create a human-only room for 2–6 players. Room games start once every selected seat is filled. Players are eliminated when they reach 200 points; the last remaining player wins.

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
With a pure sequence and a second sequence, score non-joker cards outside those sequences and any additional sets or sequences made without jokers; spare jokers do not create extra melds for scoring. With exactly one pure sequence, exclude that sequence and score every other non-joker card. With no pure sequence, score every non-joker card, even if the hand contains other sequences or sets. Hand penalties are capped at 80 points, and jokers are shown as **Joker** in the round results.
