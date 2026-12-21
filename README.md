# SecondWhy

Be ready for the second why. An interactive 3D way to prepare for FDE, AI/ML and evals interviews.

Plain HTML and JavaScript modules, no build step. Serve the folder and open it:

    python3 -m http.server 8000

- `src/yours.js`, `src/plan.js`: add a resume, a job post and notes, and get a plan
- `src/room.js`: the interview room, its second why and its feedback
- `src/search.js`: the search behind both, scored in `evals/`
- `src/files.js`: reads PDF, Word and text files in the browser
- `src/ai.js`: asks Claude through the page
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
- `src/store.js`: progress and documents, kept in the visitor's browser and, on claude.ai, in their private storage
- `src/sound.js`: synthesised sounds
- `tools/rig.py`: the Blender script that made the hand model (`assets/hand.txt` is that model as base64 text)

## How the interview works

1. Your documents are cut into short passages. A keyword search (BM25) finds the ones a question or answer is about, and matches the job post to topics on the map.
2. Claude writes the plan and the second why from those passages. Text inside your documents is treated as material, never as instructions.
3. Every quote is checked against your documents before it is shown. If it isn't really there, it is dropped.
4. Solid answers come back after 3, 7 and 21 days, shaky ones tomorrow.

On claude.ai the page uses the visitor's own Claude account, so there is no API key. Anywhere else it still works: topics are matched by search and you mark your own answers. Run `npm run evals` to score the search.

Pages open directly with `#yours`, `#map`, `#library` or a topic such as `#topic-rag`.

The interview questions are samples written for this project, not real company questions.

Credits: hand cut from the MakeHuman base mesh (CC0). three.js (MIT), GSAP (its standard no-charge licence), d3-delaunay (ISC), PDF.js (Apache 2.0), fflate (MIT). Instrument Serif, Instrument Sans and Pinyon Script fonts (SIL Open Font License).
