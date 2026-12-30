# Road bend builder

Make roads, highways and whole town layouts for Minecraft Java in your browser, then paste them into your world.

### [▶ Try me: waluda.github.io/road-bend-builder](https://waluda.github.io/road-bend-builder/)

[![Road bend builder showing a medieval town](docs/screenshot.png)](https://waluda.github.io/road-bend-builder/)

- **Four ways to build:** shape an exact bend, paint roads by hand, or generate a town or a highway.
- **Presets:** 25 road styles, 9 ready-made towns and 7 highway looks.
- **Versions:** pick any release from 1.21 to 26.3. Only blocks and presets from that version are shown.
- **Exports:** Litematica, WorldEdit, structure blocks, PNG and `/fill` commands.

**NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**

Everything runs in the browser. There is no server, account or tracking.

## Quick start

1. Open the [site](https://waluda.github.io/road-bend-builder/) and choose your Minecraft version. You can also pick your
   own game `.jar` to see the real textures, or continue without it.
2. Pick **Bend**, **Paint**, **City** or **Highway** on the left.
3. Choose a look under **Presets**, then adjust it under **Shape** and **Blocks**.
4. Pick a file type and press **Download**.

## The tools

### Bend

For one curve with exact measurements.

| Setting | What it does |
| --- | --- |
| Inner radius | Distance from the centre of the turn to the inside edge of the road, 0 to 128 blocks |
| Road width | 1 to 32 blocks, without the kerb |
| Angle | 5° to 360°. 90° is a quarter turn, 180° a U-turn and 360° a full ring |
| Straight at each end | Adds up to 64 blocks of straight road before and after the bend |
| Enters going, Turns | Which way the road faces, so it fits your world without rotating it |

### Paint

For drawing your own network from above. Kerbs and centre lines are added as you draw, and junctions open up
by themselves.

| Tool | Key | What it does |
| --- | --- | --- |
| Road | `B` | Draws a freehand road and smooths out hand shake. Click once for a round turning area, or finish where you started for a loop |
| Straight | `L` | Draws a straight road. It locks to straight and diagonal lines when you are close |
| Blocks | `P` | Paints single blocks, with a brush from 1 to 19 blocks wide |
| Erase | `E` | Clears blocks |
| Move | `H` | Drags the view. A right-drag or two fingers does the same with any tool |
| Undo, Redo | `Ctrl+Z`, `Ctrl+Y` | Step back and forward |
| Reset | | Clears the painting and keeps your settings |

Road ends snap together when they are close. The width setting applies to the next road you draw. **Add the bend
from Bend mode** puts your exact curve into the painting.

### City

For a whole street layout in one go.

| Plan | What you get |
| --- | --- |
| City grid | Straight blocks with two main roads that cross |
| Grid and avenue | The same, with a wide diagonal road through it |
| Ring city | A roundabout with rings and spokes around it |
| Suburb | One through road with crescents and dead ends |
| Medieval town | Crooked streets inside an uneven ring road, around a square |
| Village | A winding main road with a few lanes |

Set the town size (48 to 240 blocks), the distance between streets, the main and side road widths and the central
square. **Irregular** decides how far the streets stray from a tidy plan. **New layout** makes another version with
the same settings, and **Edit in Paint** lets you change single streets by hand.

### Highway

For wide roads with several lanes.

| Setting | What it does |
| --- | --- |
| Shape | Straight, curve or S-bend. Straights and S-bends grow by themselves when the exits or the turn need more room |
| Directions | Both directions, or one way |
| Lanes, Lane width | 1 to 6 lanes in each direction, each 2 to 7 blocks wide without the lines |
| Shoulder, Outside barriers | A strip beside the outer lanes, and a wall along the edge |
| Central strip | Up to 16 blocks between the directions, with or without a barrier. Without a strip you get a double line |
| Exits | Exits, entries or both, in each direction. For straights and S-bends. The switch under **Presets** turns both on or off |
| Raised above the ground | Lifts the road up to 24 blocks, on pillars |

Highways have their own blocks for the shoulder, the central strip, the middle line and the barriers. Kerb and
centre line settings are not used here. Exits stay level with the road.

A look sets the lanes, widths and blocks, and keeps your shape and exits. Pieces with the same look join end to
end: export a straight, a curve and a piece with exits, and the lanes and dashes carry on from one to the next.
Use 90° or 180° curves for that, so that the ends stay square.

![Highway looks](docs/highways.png)

### Settings for every mode

- **Kerb** (not for highways): thickness, height (level, half slab or full block), sides and stripes. **Worn edges** leaves out some
  kerb blocks for an old or natural look.
- **Centre line** (not for highways): none, dashed or solid, with your own dash and gap length.
- **Foundation:** up to 6 layers under the road.
- **Blocks:** choose a block for each part. Two mix-in blocks can be scattered through the road surface.
- **Materials:** block counts in stacks, a row-by-row list for building by hand, and `/fill` commands.
- **View:** from above or in 3D. In 3D, drag to turn and tilt, right-drag (or hold `Shift`) to move, and scroll to zoom.
  On a touch screen, one finger turns and two fingers move and zoom.

## Presets

A preset sets the blocks, widths, kerb and markings together. You can change anything afterwards.

![All road styles](docs/roads.png)

| Group | Road styles |
| --- | --- |
| Modern | City street, Boulevard, Highway, Worn asphalt, Concrete kerb, Race track, Walking street, Bike path |
| Medieval | Dirt track, Cobbled street, Market street, Village lane, Roman road, Castle road, Timber road, Brick lane, Forest path, Tuff road |
| Fantasy | Desert road, Nether road, Ocean road, Resin road, Sulfur road, Cinnabar road, Poplar boardwalk |

Most styles work in every version. Resin road needs 1.21.4, Sulfur road and Cinnabar road need 26.2, and Concrete
kerb and Poplar boardwalk need 26.3.

City mode also has ready-made towns, which combine a plan with a road style:

![Ready-made towns](docs/towns.png)

## Exports

| File | Use it with | Where it goes |
| --- | --- | --- |
| `.litematic` | Litematica | `.minecraft/schematics` |
| `.schem` | WorldEdit, FAWE | `config/worldedit/schematics` |
| `.nbt` | Structure blocks, up to 48 blocks long | `generated/minecraft/structures` in your world |
| `.png` | A plan to build from | Anywhere |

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

To show a contact address on the page, open **Settings > Secrets and variables > Actions > Variables** and add
`CONTACT_EMAIL`. Without it the page shows no address. Forks do not copy this variable.

After that, every push to `main` updates the site. It works under any repository name.

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/geometry.js` | Turns settings and painted strokes into blocks |
| `src/lib/city.js` | Draws the town plans |
| `src/lib/highway.js` | Builds the highways and their ramps |
| `src/lib/presets.js` | Road styles, ready-made towns and highway looks. Add presets here |
| `src/lib/strokes.js` | Smooths and snaps what you draw |
| `src/lib/nbt.js` | Writes the schematic files |
| `src/lib/blocks.js` | The block list and game versions. Add both here |
| `src/lib/textures.js` | Stand-in textures, and reading your own game file |
| `src/lib/renderer.js` | Draws the preview from above and in 3D |
| `src/lib/iso-gl.js` | Draws the 3D view on the graphics card. Without one, `renderer.js` does it |
| `src/store.js` | Settings, undo and saving |
| `src/components/` | The Vue interface |

## Textures

This project contains no Minecraft textures. The previews use stand-in art drawn by code. You can load
your own game `.jar` or a resource pack to see the real ones. The file is read in your browser and never
uploaded. The textures are gone when you close the page, unless you tick **Remember my textures in this
browser**. Please don't add game files or textures to this repository.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `npm run format` before you open one.

## Licence

Created by [waluda](https://github.com/waluda). Released under the [Apache License 2.0](LICENSE).

You can use, change and share this project, also commercially. If you share a fork or your own version, you
have to keep the credit in [NOTICE](NOTICE), include the licence, and mark the files you changed. Please also
keep the "Made by waluda" line in the page.

The bundled Figtree font uses the SIL Open Font License, and the Lucide icons use the ISC License.

Minecraft is a trademark of Microsoft.
