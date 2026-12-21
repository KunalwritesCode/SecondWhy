# SecondWhy

Be ready for the second why. An interactive 3D way to prepare for FDE, AI/ML and evals interviews.

Plain HTML and JavaScript modules, no build step. Serve the folder and open it:

    python3 -m http.server 8000

- `src/content.js`: titles, colours and the 18 interview questions, six per role
- `src/map-data.js`: 36 topics and 62 links, each with its reason
- `src/sources.js`: 27 free sources, with certificate notes and the date they were checked
- `src/main.js`: the sequence, from opening title to handshake, and moving between pages
- `src/stage.js`: camera, lights, hand placement, tile orbit
- `src/backdrop.js`: the valley, lake, mist, night and titles
- `src/hands.js`: hand poses, skin and glossy green
- `src/air.js`: petals, fireflies and the glow
- `src/tiles.js`: glass tiles and the shatter
- `src/map.js`, `src/mapui.js`: the topic map, in 3D and on the page
- `src/library.js`: the free-sources library and its filters
- `src/store.js`: progress, kept only in the visitor's browser
- `src/sound.js`: synthesised sounds
- `tools/rig.py`: the Blender script that made the hand model (`assets/hand.txt` is that model as base64 text)

Pages open directly with `#map`, `#library` or a topic such as `#topic-rag`.

The interview questions are samples written for this project, not real company questions.

Credits: hand cut from the MakeHuman base mesh (CC0). three.js (MIT), GSAP (its standard no-charge licence), d3-delaunay (ISC). Instrument Serif, Instrument Sans and Pinyon Script fonts (SIL Open Font License).
