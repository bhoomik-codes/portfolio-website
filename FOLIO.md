# BIXPURR: Folio Edition

A static first-person browser game. Run `npm ci` and `npm run build` to produce the GitHub Pages export in `out`. The entry is the game; the alternate portfolio index is accessible through the inventory or when WebGL is unavailable. No server, tracking, or paid service is needed.

* Home: an autumn valley and an A-frame cabin with biography, experience, and education exhibits.
* Trophy Room: an explorable stone stronghold with primary projects and award pedestals.
* Redstone Lab: a 43 × 53 block copper-and-deepslate workshop with 13 exhibits: the project archive, live builds, and an open-source gallery. The original Sponge v3 build is in `public/folio/worlds/bixpurr-redstone-lab.schem`; rebuild it with `python3 scripts/build-redstone-lab.py`. Its redstone fixtures are decorative. For working circuits, use Wildermere’s Redstone demo seed.

Lab layout references: the [Schemcraft laboratory](https://www.schemcraft.com/schematics/ultimate-redstone-laboratory-survival-base) for its central floor and side wings, and the [MinePilot Redstone Computer Museum](https://www.myminepilot.com/builds/redstone-computing-laboratory) for copper wayfinding and walk-through exhibits. The Lab uses its own schematic, not either downloaded build.

Desktop: WASD, mouse or drag, Space, Shift, 1–9, E, Esc, right click, R. Mobile: joystick, swipe to look, and touch action buttons. Default FOV 99. Discoveries, settings, and the imported skin stay in this browser. Item art and the reference-based character are not official Minecraft assets. See `public/folio/CREDITS.txt`.

Browser game references: [noa](https://github.com/fenomas/noa) for a dedicated voxel game view; the user’s screenshots informed the flow and spacing. No code was copied from noa.

## Folio Edition 2.1

- **Dressing Room:** import a standard 64×64 Java Edition PNG in Classic or Slim, or a legacy 64×32 PNG in Classic. Skins are validated, stored on this browser only, and used by the animated player, inventory portrait, and first-person right arm. Reset restores the original Folio skin.
- **Wildermere:** choose a seed in Select World. The same seed reproduces its terrain, tree layout and lakes. WASD moves, Shift crouches, double-tap W to sprint, C zooms, Space jumps or swims, and F5 or V cycles first-person, third-person back, and third-person front views. On touch, use the on-screen camera and Jump / Swim controls.
- **Creator Studio:** export a selected cuboid with WorldEdit `//copy` and `//schem save name`. Import a Sponge v2 or v3 `.schem` from Select World → Creator Studio. Plain Minecraft Target Blocks become exhibit anchors; leave two blocks of clearance above them and choose an existing exhibit for each marker. The preview starts outside the positive-Z edge facing toward the structure; leave an entrance on that edge or a path around it. The imported file and marker bindings stay in this session. Nothing is published. Send the final schematic, entrance direction and marker-to-exhibit list for a production world replacement.
- Import approximates unsupported colors and block shapes; it ignores commands, entities and stateful block data. It does not read old MCEdit `.schematic` files or run Minecraft redstone. This is an explorer, not a survival or build editor.

## Folio Edition 2.2

**Authored rooms.** Register each room in `src/components/folio/venue.ts`. Set a raw
`url` (a local Pages asset or a CORS-enabled HTTPS file), `format` (`litematic`
or `schem`), optional `spawn` in exported local block coordinates, optional
`border` margin, and a `markers` mapping from `x,y,z` to that room's exhibit
index. The mesh uses the file's block palette and states. The Cabin URL points
to the original block geometry with file author, editor metadata, and entities
removed. Target Blocks are not drawn: their positions anchor the exhibits.
Trophy Room and Redstone Lab keep their existing Adventure models until you
supply separate files. The browser doesn't run Minecraft or simulate Redstone.

Creator Studio accepts a local file or a raw HTTPS link (the host must permit CORS). It reads Litematica and Sponge v2/v3 with 2 MiB compressed,
8 MiB unpacked, 128 blocks per axis, 50,000 visible blocks, and 256 actual block
states per selection. Choose one exhibit per Target Block, then walk the preview.
Common stairs, slabs, fences and panes use block state. Unsupported models or
missing textures may look different from Java Edition.

**Shared art.** Both the registered-room renderer and the Creative catalogue
use `blocks-ppf.png`, a block-only atlas from [Pixel Perfection Fidelity for
Java 26.3](https://modrinth.com/resourcepack/pixel-perfection-fidelity/version/R2.0-88.97).
Run `python scripts/import-folio-block-pack.py pack.zip [extra_tile_name ...]`
to update this selection from the same pack. The Creative catalogue derives
its additional cube choices from the atlas rather than per-room code. Assets
and changes are credited in `public/folio/CREDITS.txt`.

**Wildermere Creative.** Seed defaults to a new random value each page load;
enter the same seed to get the same base terrain. The world streams 16×16
horizontal chunks around the player. Terrain uses seeded height/cave noise;
only exposed faces are sent to WebGL; off-camera chunks beyond the load radius
drop their generated blocks and GPU meshes. Sparse edit deltas remain in this
page's RAM until refresh or close. No server or multiplayer. Worldgen design
references: [noa’s browser voxel engine](https://github.com/fenomas/noa) for
chunk lifecycle and [FastNoiseLite](https://github.com/Auburn/FastNoiseLite) for
noise design. Folio's code is local and does not depend on either library.

Left-click to break; right-click to place. E opens the searchable Creative
block catalogue: pick a numbered hotbar slot, then pick its block. Desktop
mouse wheel also changes slots. Touch uses the Break and Place buttons.

### Wildermere biomes and controls
Seeded meadow, woodland, taiga, dunes, and highlands have distinct surfaces,
trees, flowers/grass, beaches and exposed rock. The top layer and tree species
share the block atlas with imported builds. Animals are passive, nearby and
bounded; no animal state is saved. A four-minute cycle changes light and sky
in Wildermere only. Shift crouches, double-tap and hold W to sprint, and hold
C to zoom. Crafting, animal interactions, and multiplayer are not implemented.

### Water and Creative inventory
In Wildermere, hold Space (or the touch Jump / Swim button) to surface and
hold Shift (or the touch Dive button) to descend. Move toward a normal-height
shore while surfacing to climb out. Creative inventory tabs group placeable
items; the search field spans all tabs. Equip a Water Bucket and use Place
(right-click) against a block to pour; use Break (left-click) to scoop
a source. Water falls and then spreads up to seven horizontal cells, with a
different height at each distance. Solid blocks redirect flow, and removing
the source drains it unless another source is feeding it. The browser game
does not implement waterlogging or infinite-source formation.
Run `node scripts/check-wildermere-swim.mjs` and
`node scripts/check-wildermere-fluid.mjs` for regression coverage.

### Creative flight
Double-tap Space or the touch Jump button in Wildermere to take off.
Hold Space / Ascend to climb and Shift / Descend to lower yourself. Double-tap
again to fall, or descend onto solid ground to land. Flight does not let you
pass through blocks and is not available in Adventure worlds.

### Wildermere Redstone and height
Select **Redstone demo seed** in the Wildermere world picker. Aim down at
the lever in front of spawn and use right-click or the touch use button.
The lever powers a line of dust and lights the lamp. The Creative Redstone
tab contains real simulated components, not decorative copies: Redstone
Dust (15 signal levels), Block, Lever, Stone Button, Stone Pressure Plate,
Redstone Torch, Repeater, Comparator, Observer, Redstone Lamp, Copper Bulb,
Piston, Sticky Piston, Iron Door, Iron Trapdoor, Daylight Detector and Note
Block. Right-click/F changes settings or triggers a device, Shift + click
places against devices, and R rotates directional parts. Footplates sense
the player. Pistons push up to 12 eligible blocks; sticky pistons can pull
one back. Circuits and world edits last for the open session only.

This is a Java-style circuit sandbox, not a complete Minecraft simulator.
It does not reproduce quasi-connectivity, every update-order edge case,
wall-mounted torches, item-container comparators, or dispenser/hopper
automation. Doors and mechanical parts use simplified browser collision.

Wildermere can build from the solid base at Y=-64 to the highest usable block
at Y=319. Seeded bedrock thins out from -63 through -60, and cannot be broken
or placed. High builds use sparse storage. See
[Mojang's Java Overworld height notes](https://www.minecraft.net/en-us/article/caves---cliffs--part-ii-out-today-java).

Chest and hopper inventories use 27 and 5 real slots. Open a container with
right-click, then pick a hotbar item and fill a slot. Hoppers pull from a
container above and push into their outlet every four redstone ticks; power
locks a hopper. Comparators read fill ratio. For a side outlet, crouch and
place the hopper against a chest's side; for down, place on top. Honey and
slime carry attached blocks but not each other, and obsidian anchors can't
be pushed. A bell rings on use or rising power. Powered TNT flashes, then
changes only the generated sandbox, can chain-prime other TNT, and respects
bedrock and obsidian. Double chests, item entities, and every vanilla
component are not implemented.
