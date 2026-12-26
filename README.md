# Zombie Card Database

Zombie Card Database is an unofficial Zombicide companion site with two parts:

- **Card Database**: search and filter the cards.
- **Player Boards**: the whole party's inventories on a see-through page for use as an OBS browser source.

Zombie Card Database is an unofficial, fan-made website. It is not affiliated with, endorsed, sponsored or approved by Asmodee, Guillotine Games or CMON. Zombicide and all related names, logos, characters, artwork and card text are trademarks and/or copyrighted works of their respective owners. Card images are used for non-commercial, informational purposes only.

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

The same card in several decks or expansions is one row for each. Rows that match in game, name, stats and text show as one card, with a tag for each expansion and separate Starter tags. Pointing at a tag shows that printing's picture. A card whose stats or text differ stays separate.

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

Start a party on the Player Boards page: give it a name and choose how many Survivors it has. Boards for one Survivor made earlier still open from the same page or by address.

| Board | Address | OBS source size |
| --- | --- | --- |
| Whole party, 1 to 6 Survivors | `#/party/your-name` | 1920 × 1080, or 1920 × 1400 for 5 or 6 |
| One Survivor | `#/board/your-name` | 1280 × 680 |

1. Open a party or board in your browser and set it up.
2. Choose **Copy OBS link**. The link carries the whole setup.
3. In OBS, add a Browser source and paste the link as the URL. It opens with the controls hidden.
4. To change it during a stream, copy a new link and use it as the source's URL, either by hand or [from Twitch chat](#update-a-party-from-twitch-chat). Or right-click the source, choose **Interact** and click the page to show the controls. Choose **Hide controls** when done.

The controls and the card list open below the boards, never over them. To keep them off a party's stream, crop the bottom of the source in the scene.

Switch on **Crop lines** in the controls to mark the same-size area around each Survivor on a party page, for showing one Survivor at a time from a cropped copy of the source. Crop just inside a line to leave it out. The lines start off. The OBS link carries your choice, so copy a new link after changing it.

To move a card, drag it to another slot, or click it and then click the slot. If that slot is full, the two cards swap. On a party board this also works between Survivors.

A party board keeps each Survivor's cards in one row, places Survivors side by side on a wide source, and makes the cards as large as will fit, so the source can be any size. Cards are always sized as if everyone had Hoard, in every game. They keep their size and place when you switch Hoard or the game, add wounds or show the controls. Only the number of Survivors and the source's size change the layout.

Boards are saved in the browser that shows them, and OBS has its own storage. Changes made in OBS survive a refresh or restart. Changes made in a normal browser after copying the link reach OBS only when you copy a new link and paste it in, and that replaces the changes made in OBS.

A game added to `src/data/games.js` with more slots than the others makes the cards smaller on every board.

### Update a party from Twitch chat

A party's OBS link is short enough for a Twitch message, so a helper on another computer can update the stream with [Streamer.bot](https://streamer.bot):

1. The helper opens the party in their own browser, arranges the cards and chooses **Copy OBS link**.
2. They type `!party ` in chat, paste the link and send it.
3. Streamer.bot sets the link as the OBS source's URL.

To set it up, make a Streamer.bot command for `!party` that only people you trust can use, because it puts any link they send on your stream. Give its action one sub-action, **OBS Studio > Sources > Set Browser Source URL**, with your scene, your party source and `%rawInput%` as the URL.

- Opening the last link from chat shows what it put on stream, so anyone can carry on from there. The controls are hidden at first: click the page.
- A link replaces changes made in OBS with Interact. Copy the link again to send the same party twice, because OBS ignores a URL it already has.
- OBS reloads the source for each new link, so the boards disappear for a moment.
- A damaged link leaves the party as it was last saved in OBS, as long as the party's name in it is intact.
- Six full Survivors fit. The controls warn you if long names make a link too long for chat.

One Survivor's board has a longer link that may not fit in a message.

## Put it on GitHub Pages

1. Push this folder to a GitHub repository, on a branch called `main`.
2. In the repository, open Settings > Pages and set Source to **GitHub Actions**.
3. Run the "Deploy to GitHub Pages" workflow from the Actions tab, or push again.

The site works under any repository name. Page addresses sit after a `#`, so direct links and refreshes work without extra setup.
