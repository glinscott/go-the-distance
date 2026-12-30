# Go the Distance

A slingshot car game in Three.js, built for iPad. Play it at https://glinscott.github.io/go-the-distance/. On an iPad, add it to the home screen and play from the icon.

- `npm run dev`: play at http://localhost:5180 (an iPad on the same Wi-Fi can use the "Network" address it prints)
- `npm run bot`: bots play every level and report how many runs each takes
- `npm run bot -- reach`: how far the average bot gets at each upgrade level
- `npm run bot -- -v`: every run of one average player
- `npm run kid`: an eight-year-old test player goes through the whole game; reports real play time and dull stretches
- `npm run film` makes `films/big-crunch.mp4`, a video of the Big Crunch cutscene with sound (needs `npm run dev` running, Chrome and ffmpeg).
- `npm test`: checks that saved progress survives updates; run it before every release
- `npm run record`: records the music and sound effects again (needs ffmpeg); run it after changing anything in `tools/studio` (add `?fx` to the address for effects only, or `?new` for effects and changed songs)
- `npm run release`: tests, builds and puts the game online (the `gh-pages` branch)
- `npm run build`: the game at `dist/index.html`, with its sound files in `dist/audio`

All balance numbers are in `src/sim/config.js`. `src/sim` has no rendering code; the game and the bots share it.

The songs are written as notes in `tools/studio/songs.js`, and the instruments and effects are in `tools/studio/synth.js`. The game plays the recordings in `public/audio` and mixes them live in `src/ui/audio.js`.

Saves: progress stays in the browser on the player's device, under the key `go-the-distance-1`. Never rename that key or the game's address, or players lose their progress. A save code under Cheats moves a game to another device. The game can also run as a Claude artifact, where it saves to the player's account when they are signed in.

Offline: `tools/sw.js` keeps a full copy of the game on the device. A new release downloads in the background and shows up the next time the game is opened.

Keyboard: hold Space to pull back, arrows to aim and steer, Space again for the rocket, 1 to 6 for power-ups.
