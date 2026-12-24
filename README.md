# ASCII Christmas

A rotating 3D Christmas tree drawn entirely with ASCII characters. Click the tree, a present appears, type your code, and your Christmas card opens.

Host it with GitHub Pages (or any web server). No build, no dependencies. It won't open cards from a plain `file://` double-click because browsers block the fetches.

## Cards are encrypted

The repo only holds encrypted blobs: `cards/<id>.json`. Each card's code is its password. One slow PBKDF2 (300k rounds) on the code gives both the AES-GCM key and the file name, so neither the text nor the codes can be read from the public repo. The plain text lives in `private/`, which git ignores.

## Adding a card

1. Write the message in `private/<code>.txt`. The file name is the code: lowercase letters, numbers and dashes, e.g. `private/purple-walrus-teacup.txt`. Spaces typed in a code count as dashes, so `private/purple-walrus-teacup.txt` also opens with "purple walrus teacup". Line breaks are kept.
2. Run `node tools/encrypt.mjs` (Node 20+). It encrypts every card in `private/`, and removes encrypted cards whose `.txt` you deleted.
3. Commit and push `cards/`.

The person types the code on the present, or you can send a direct link: `https://<your-site>/cards/card.html#<code>`.

Use codes of three or more random words. Someone who downloads the repo can keep guessing codes offline, and a short code can be guessed.
Keep a backup of `private/`: it's the only readable copy, and lost codes can't be recovered.

## Card templates

Start a card with `@<template>` on its own first line to give it its own animated artwork. Split the words into a title, a message and a sign-off with lines of `---`; the words then type themselves out beside the picture:

```
@snowglobe
Merry Christmas, Sam!
---
Wishing you a cosy Christmas and a happy new year.
---
Love,
Alex
```

Without the `---` lines everything becomes the title. Without the `@` line the card opens in the plain framed style.

| Template | Artwork |
|---|---|
| `@snowglobe` | A snow globe with a cottage and a pine. It is shaken now and then, and the snow swirls and settles |
| `@fireplace` | A crackling fire under a mantel with stockings, a garland and presents |
| `@candles` | Three dripping candles and holly. A draught blows one out, and it lights again |
| `@aurora` | The northern lights over mountains and pines, mirrored in a lake by a lit cabin |
| `@snowman` | A snowman in a top hat and scarf who waves, under a crescent moon |
| `@sleigh` | A sleigh and four reindeer flying across the moon over a sleeping village |
| `@bauble` | A glass bauble swinging on a pine branch, with lights reflected in it |
| `@gingerbread` | A gingerbread house with chasing lights, candy canes and a gingerbread man who hops and waves |
| `@wreath` | A pine wreath with berries and a bow, and lights that change pattern |
| `@snowflake` | A snowflake that grows branch by branch, melts away, and grows again, different every time |
| `@cocoa` | Hot chocolate with marshmallows, a candy cane, a cookie and curling steam |
| `@bells` | Two golden bells on a bow, swinging and ringing out sparkles |
| `@rose` | A red rose with falling petals, and a little vampire in the corner who waves now and then |

To try a template with sample words, open `https://<your-site>/cards/card.html?theme=<template>`, for example `?theme=bells`.
