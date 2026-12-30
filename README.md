# Road bend builder

Make roads and whole town layouts for Minecraft Java in your browser, then paste them into your world.

![Road bend builder](docs/screenshot.png)

- **Bend mode:** set the inner radius, width, angle, straights, kerbs and centre line.
- **Paint mode:** draw roads freehand or straight. Junctions join up by themselves.
- **City mode:** six town plans, from city grids to crooked medieval streets. Edit any town by hand in Paint mode.
- **Presets:** 25 road styles (modern, medieval and fantasy) and 9 ready-made towns.
- **Versions:** pick any release from 1.21 to 26.3. Only blocks and presets from that version are shown.
- **Real block names:** over 150 blocks built in, plus every standard full block from your own game file.
- **Exports:** `.litematic` (Litematica), `.schem` (WorldEdit, FAWE), `.nbt` (structure blocks), PNG and `/fill` commands.

Everything runs in the browser. There is no server, account or tracking.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev      # local site that updates as you edit
npm test         # engine tests
npm run build    # finished site in dist/
```

## Put it on GitHub Pages

1. Push this folder to a GitHub repository with a `main` branch.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, pick **Deploy to GitHub Pages** and press **Run workflow**.

After that, every push to `main` updates the site. It works under any repository name.

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/geometry.js` | Turns settings and painted strokes into blocks |
| `src/lib/city.js` | Draws the town plans |
| `src/lib/presets.js` | Road styles and ready-made towns. Add presets here |
| `src/lib/strokes.js` | Smooths and snaps what you draw |
| `src/lib/nbt.js` | Writes the schematic files |
| `src/lib/blocks.js` | The block list and game versions. Add both here |
| `src/lib/textures.js` | Stand-in textures, and reading your own game file |
| `src/lib/renderer.js` | Draws the preview from above and in 3D |
| `src/store.js` | Settings, undo and saving |
| `src/components/` | The Vue interface |

## Textures

This project contains no Minecraft textures. The previews use stand-in art drawn by code. You can load
your own game `.jar` or a resource pack to see the real ones. The file is read in your browser and never
uploaded. Please don't add game files or textures to this repository.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `npm run format` before you open one.

## Licence

Created by [waluda](https://github.com/waluda). Released under the [Apache License 2.0](LICENSE).

You can use, change and share this project, also commercially. If you share a fork or your own version, you
have to keep the credit in [NOTICE](NOTICE), include the licence, and mark the files you changed. Please also
keep the "Made by waluda" line in the page.

The bundled Figtree font uses the SIL Open Font License, and the Lucide icons use the ISC License.

This is an unofficial tool. It is not made by, approved by or linked with Mojang or Microsoft.
Minecraft is a trademark of Microsoft.
