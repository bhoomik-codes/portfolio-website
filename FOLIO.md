# BIXPURR: Folio Edition

A static first-person browser game. Run `npm ci` and `npm run build` to produce the GitHub Pages export in `out`. The entry is the game; the alternate portfolio index is accessible through the inventory or when WebGL is unavailable. No server, tracking, or paid service is needed.

* Home: an autumn valley and an A-frame cabin with biography, experience, and education exhibits.
* Trophy Room: an explorable stone stronghold with primary projects and award pedestals.
* Redstone Lab: a cavern gallery with smaller experiments and repositories.

Desktop: WASD, mouse or drag, Space, Shift, 1–9, E, Esc, F/right click, R. Mobile: joystick, swipe to look, and touch action buttons. Default FOV 99. Discoveries, settings, and the imported skin stay in this browser. Item art and the reference-based character are not official Minecraft assets. See `public/folio/CREDITS.txt`.

Browser game references: [noa](https://github.com/fenomas/noa) for a dedicated voxel game view; the user’s screenshots informed the flow and spacing. No code was copied from noa.

## Folio Edition 2.1

- **Dressing Room:** import a standard 64×64 Java Edition PNG in Classic or Slim, or a legacy 64×32 PNG in Classic. Skins are validated, stored on this browser only, and used by the animated player, inventory portrait, and first-person right arm. Reset restores the original Folio skin.
- **Wildermere:** choose a seed in Select World. The same seed reproduces its bounded terrain, tree layout and lake. WASD moves, Shift sprints, C crouches, Space jumps or swims, and F5 or V cycles first-person, third-person back, and third-person front views. On touch, use the on-screen camera and Jump / Swim controls.
- **Creator Studio:** export a selected cuboid with WorldEdit `//copy` and `//schem save name`. Import a Sponge v2 or v3 `.schem` from Select World → Creator Studio. Plain Minecraft Target Blocks become exhibit anchors; leave two blocks of clearance above them and choose an existing exhibit for each marker. The preview starts outside the positive-Z edge facing toward the structure; leave an entrance on that edge or a path around it. The imported file and marker bindings stay in this session. Nothing is published. Send the final schematic, entrance direction and marker-to-exhibit list for a production world replacement.
- Import approximates unsupported colors and block shapes; it ignores commands, entities and stateful block data. It does not read old MCEdit `.schematic` files or run Minecraft redstone. This is an explorer, not a survival or build editor.
