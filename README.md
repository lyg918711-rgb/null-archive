# NULL ARCHIVE

[项目计划与目前进度](PROJECT_PROGRESS.md) · [全部出口](LEVEL_EXITS.md) · [模型与实机截图](MODEL_PREVIEW.md) · [原始开发对照表](DEVELOPMENT_ROADMAP.md)

A browser game prototype built with Vite and Three.js. Drag to look around the laboratory and click or tap objects to inspect them.

## Run locally

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Use `npm run build` to create a production build, or `npm run preview` to serve that build locally.

The game opens on a start screen. **保存并退出** saves progress in the current browser and returns to the start screen. Continue on the same page to resume in place. After a reload, continue in the last level from a saved position or safe entrance. Level 0 saves your position and view. Level 37 has a Deep Water checkpoint. Level 94 keeps completed frames of the throne trial. Level 188 keeps radio and power progress.

## Free exploration

Enter `9` (midnight suburb), `10` (wheat fields), `33` (mall), `5` (hotel), `end` (library) or `3999` (arcade) in the terminal. Move with WASD, hold left Shift to run, and drag to look around. Touch devices have a movement pad. Use 返回实验室 to leave. Follow the route prompts and press E or tap the interaction button. Use a scene exit to earn completion. See [all exits](LEVEL_EXITS.md).

Use Space to jump and C to toggle crouching in all 16 levels. Touch devices have jump and crouch buttons. In Level 37, use C to crouch ashore and hold it to dive while swimming. Space speeds up surfacing underwater.

The lab terminal accepts `routes` and `routes 11` for a route summary or the exits from a specific level. The archive tracks each successful crossing. Discover all three links in the hotel → suburb → field → hotel loop to recover an optional transcript. Level 94 has a wind-up pursuer at night. Enter a house or switch back to daylight to evade it. Run `node --test tests/*.test.js` for the regression suite.

## Optional investigation · 水印

Switch the lab to the past and inspect sheet 02 on the notice board. Follow the stamped copy through the present and future. The third memory page from Level 37 can be collected before or during this investigation. Solving the case adds an epilogue to 互证回声 without changing ending requirements or signal classifications.

## Stage one

- 3D laboratory with a 2D fallback if WebGL initialization fails.
- Hover or click to open the archive drawer; backpack stays at the upper right, with character profile and memory book in the lower bar.
- Terminal, notice board, and cabinet open focused investigation screens. The terminal is simulated in-page and is not connected to the local command line.
- Backrooms mode locks the archive drawer and lower profile and memory buttons, leaving the backpack available. Entering a backrooms level emits `game:backrooms-entered`; the Level 0 exit returns to the laboratory and emits `game:backrooms-exited`.
- Enter Level 0 by opening the simulated terminal, entering `0000`, and pressing Enter. Level 0 is a first-person Three.js maze with a marked EXIT door; approach it and press E to return to the laboratory. Desktop uses WASD and pointer lock, mobile uses a virtual joystick and touch look.
- Enter Level Fun by entering `fun` in the simulated terminal. This level now loads the supplied standalone experience from `public/assets/levelfun-experience/`.
- Enter Level 11 by entering `11` in the simulated terminal. It loads the supplied standalone empty-city experience from `public/assets/level11-experience/`.
- Enter Level 37 by entering `37` in the simulated terminal. This level now loads the supplied standalone experience from `public/assets/level37-experience/`.
- Supplied experiences run inside the game's level shell, so the backpack remains available. Use **返回实验室** in the shell to leave an exploration. Use the route exit to record completion. In Level 37, approach the paper on the dry pool edge at the Deep Water entrance in the arcade baths. Press E or tap the pickup button to collect memory page 03. The cistern ladder leads to Level Fun. Accept the Bad End inside Level 14. The terminal can replay the saved ending afterward. Run `node --test tests/progress.test.js` to check save compatibility and ending conditions.
- Enter Level ! with `【` in the simulated terminal, through the boiler room in Level 5 or through the red door in Fun. Only the randomly marked door opens. It leads to Level 0, 11, 37, Fun or AERO. Getting caught by the masked pursuer leads to Level 14. Desktop uses WASD, Shift to run, mouse look and E. Mobile uses the joystick, touch look and the on-screen door button.
- The inventory collects lab items, the evidence archive stores readable source-linked clues, and the simulated terminal supports `help`, `status`, `items`, `files`, `inbox`, `time past`, `time now`, `time future`, `ending`, `L-0`, `0000`, `11`, `37`, and `【`. The level archive records visited levels and marks a level complete when its exit is used. The time selector switches the laboratory between past, present, and future; each period changes its appearance, door state, inspection text, and available time-specific clues while inventory and evidence remain. The development server provides `1234` to grant test items, evidence, and memory pages. Production builds omit the command. The `L-0` prototype gate requires the lab keycard, the experiment summary, and the backup-circuit clue; it unlocks a tinted inner-world lab view with changed investigation text and an open corridor behind the door. A button switches between the surface and inner versions. The experiment summary is a larger, clearly labeled paper stack on the table to the left of the terminal. The universe archive contains four conflicting messages, initially marked unknown; players can assign A, B, C, or unknown as a provisional source and revise that choice later. The memory book also accepts the three scattered pages, animates them into place, and reveals a page-seam clue after the first two are restored. The 13 hidden souvenirs match the design draft and can only be collected from ordinary laboratory and archive scenes, never from Backrooms levels. Tape, bunny toy, and dead goldfish are hidden in the inner-world laboratory; tarot card, catnip ball, and wall banana are in the surface-world laboratory; perfume, empty tin can, and green iron ball are in cabinet drawers; the remaining four are in the terminal, profile, universe archive, and memory book. Objects are subdued in the scene and hinted at through nearby details or archive interactions. Progress is automatically saved in this browser, including inventory, evidence, memory pages, souvenirs, universe classifications, world/time state, explored-level records, and completed endings. The terminal `ending` command opens four routes: ordinary requires the inner world, all three memory pages, and completed Level 0 and 37; the signal branch additionally requires source judgments for all four signals; the hidden route requires the page-interleaf clue; the special route also requires all 13 souvenirs. Completing the special route permanently changes the terminal status and allows a new cycle that keeps that permanent record.

The laboratory lives in [src/scenes/lab.js](src/scenes/lab.js). [src/ui/lab-illustration.js](src/ui/lab-illustration.js) handles investigation events and the fallback illustration.

## Model credits

The apothecary cabinet, chandelier, library computer and crystal jellyfish use the supplied models. Their [CC BY 4.0 credits and modifications](public/assets/props/credits.txt) and [Three.js loader license](public/assets/props/three-license.txt) ship with the build.

This work is based on "Vintage Terminal" (https://sketchfab.com/3d-models/vintage-terminal-847c174b86e24d868d25217ca2297886) by NoMoreFeelings (https://sketchfab.com/NoMoreFeelings) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/) Scaled and positioned in the scene.

[Simple Industrial ON/OFF Switch](https://sketchfab.com/3d-models/simple-industrial-onoff-switch-7dac7f04ca474bf681b56fada14f5025) by [trashbinkr](https://sketchfab.com/ChristopherKR), [Sketchfab Standard](public/assets/lab/switch/license.txt). Scaled and positioned with a reduced texture.
