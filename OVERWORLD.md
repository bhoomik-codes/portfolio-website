# Bixpurr’s Overworld

A static, playable portfolio island. Enter the world to activate movement. The case studies and résumé remain usable without the game or WebGL.

- **Desktop:** WASD or arrow keys to move; 1–7 to select a hotbar item; right-click or F to use it; left-click a nearby project hologram to punch and open its repository; E inspects a landmark, Esc closes an exhibit or exits the world. The site's normal context menu is unchanged outside the active world.
- **Touch:** drag the joystick to walk. Tap the ground as an alternative. Select a hotbar item, then use the right-thumb button. Tap Punch on a nearby project to open its repository. 
- **Accessibility:** the game's text nodes and links have a static overview below the hero. Reduced-motion preferences stop the idle orbit and spark animation. An illustrated atlas substitutes if WebGL cannot start.
- **Assets:** all architecture, avatar geometry, illustrated diagrams and map layout are original. No Minecraft assets are distributed. Four unchanged 128px tiles are from the Kenney Voxel Pack (CC0 1.0); provenance and license are in `public/overworld-textures/`.
- **Reference review:** [Bruno Simon](https://bruno-simon.com/) for spatial project navigation, [Lusion](https://lusion.co/) for staged lighting, [The First Night](https://github.com/NeerBhardwaj1/THE-FIRST-NIGHT---MINECRAFT-FIRST-PERSON-SURVIVAL-PORTFOLIO-WEBSITE) for the milestone structure, and [Jesse Zhou](https://www.jesse-zhou.com/) for a single coherent environment. No third-party reference code, models, or schematics are copied. Minecraft Blueprints’ CC0 [Aspen A-Frame](https://minecraftblueprints.org/build/aspen-aframe) and [Park Pavilion](https://minecraftblueprints.org/build/park-pavilion) informed the stepped cabin roof and hall colonnade. The island uses newly written voxel geometry, not imported schematics.
- **Verify:** `npm ci && npm run build`. GitHub Pages serves the statically exported `out/` through the existing workflow.
