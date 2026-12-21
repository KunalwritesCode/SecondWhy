# SecondWhy

Be ready for the second why. An interactive 3D way to prepare for FDE, AI/ML and evals interviews.

Plain HTML and JavaScript modules, no build step. Serve the folder and open it:

    python3 -m http.server 8000

- `src/content.js`: every title, question, answer point, link and colour
- `src/main.js`: the sequence, from opening title to handshake
- `src/stage.js`: camera, lights, hand placement, tile orbit
- `src/backdrop.js`: the valley, lake, mist, night and titles
- `src/hands.js`: hand poses, skin and glossy green
- `src/air.js`: petals, fireflies and the glow
- `src/tiles.js`: glass tiles and the shatter
- `src/sound.js`: synthesised sounds
- `tools/rig.py`: the Blender script that made the hand model (`assets/hand.txt` is that model as base64 text)

Credits: hand cut from the MakeHuman base mesh (CC0). three.js (MIT), GSAP (its standard no-charge licence), d3-delaunay (ISC). Instrument Serif, Instrument Sans and Pinyon Script fonts (SIL Open Font License).
