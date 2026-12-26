# zombicide-card-database

Survivor Kit is an unofficial Zombicide companion site with two parts:

- **Cards**: search and filter the equipment cards.
- **Player boards**: one survivor's inventory on a see-through page, for use as an OBS browser source.

Not affiliated with the publishers of Zombicide.

## Run it

Needs [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Open the address it prints. Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Checks the card list, board logic and addresses |
| `npm run build` | Builds the site into `dist/` |
| `npm run check-images` | Lists cards without an image, and images that match no card |

## Change the cards

Edit or replace `src/data/cards.csv`, keeping the column names. Nothing else needs converting.

A card with two ways to attack is two rows with the same game, expansion, deck and name. The site shows them as one card.

The same card in several decks or expansions is one row for each. Rows that match in game, name, stats and text show as one card, with a tag for each expansion and separate Starter tags. Pointing at a tag shows that printing's picture and number of copies. A card whose stats or text differ stays separate.

## Add card images

Put images (PNG, JPG or WebP) in `card-images/`, in this layout:

```
card-images/{Zombicide Edition}/{Expansion}/{Deck}/{Card Name}.png
card-images/2nd Edition/Core Box/Epic/Ma's Shotgun.png
```

Cards are drawn at the size ratio of the real ones, 41 × 63 mm. Crop images to the card's edge, at least 600 × 922 pixels if you can. An image with other proportions is shown whole, with a gap at the sides or top.

Capitals, accents and punctuation don't have to match the CSV. Leave off a dot at the start of a name: the image for `.38` is `38.png`. Run `npm run check-images` to find mistakes.

A card printed in several decks or expansions needs only one image. A card without its own image borrows one from a card with the same game, name, stats and text. If a printing looks different, add its own image and that one is used. Cards with no image to use show as text.

## Change the inventory slots

`src/data/games.js` sets the slots for each game:

| Game | Hands | Backpack | With Hoard |
| --- | --- | --- | --- |
| 2nd Edition | 2 | 3 | 5 in the backpack |
| Undead or Alive | 2, plus 1 Favorite Weapon | 3 | No Hoard switch |

The **Hoard** switch in the board's controls adds the 2 extra backpack slots. If you switch it off while those slots hold cards, they stay until you move or remove the cards. To offer the switch in another game, add `hoardSlots: 2` to its backpack.

## Use a board in OBS

1. On the Player boards page, name a board and copy its address, which ends in `#/board/your-name`.
2. In OBS, add a Browser source with that address, 1280 wide and 680 high. A tall, narrow source also works.
3. Right-click the source, choose **Interact**, and fill the board.
4. Choose **Hide controls**. Click anywhere on the board in Interact to bring them back.

To move a card, click it and then click another slot. If that slot is full, the two cards swap.

Boards are saved in the browser that shows them. OBS has its own storage, so edits in a normal browser tab don't reach OBS.

## Put it on GitHub Pages

1. Push this folder to a GitHub repository, on a branch called `main`.
2. In the repository, open Settings > Pages and set Source to **GitHub Actions**.
3. Run the "Deploy to GitHub Pages" workflow from the Actions tab, or push again.

The site works under any repository name. Page addresses sit after a `#`, so direct links and refreshes work without extra setup.
