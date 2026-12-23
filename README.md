# SecondWhy

Be ready for the second why. An interactive 3D way to prepare for FDE, AI/ML and evals interviews.

Plain HTML and JavaScript modules, no build step. Serve the folder and open it:

    python3 -m http.server 8000

- `src/start.js`: the opening screen's words and three ways in, or where you left off
- `src/study.js`: the study planner's logic: a goal, the route to it through the map, what fits each day
- `src/studyui.js`: the Study page
- `src/focusroom.js`, `src/focus-core.js`: the Focus room, a timed session with the sun as the clock
- `src/ambience.js`: its sounds, all made in the browser
- `src/books.js`: audiobooks for the breaks
- `src/covers.js`: what a strong answer covers, for topics without a glass tile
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
- `src/sound.js`: synthesised sounds, always on from the first click
- `tools/rig.py`: the Blender script that made the hand model (`assets/hand.txt` is that model as base64 text)

## Finding your way around

The opening screen says what the app is for and asks why you came. Every page is open from the first second, and a click made during an animation is remembered.

| If you | Go to |
|---|---|
| don't know where to start | Study |
| want to sit down with one topic | Focus |
| have five minutes | Practice |
| have an interview coming | Interview |
| want to see how topics connect | Map |
| need a free course or certificate | Library |

## How the study plan works

1. A goal is a role, a job post or any topics on the map. The route is everything those rest on, each topic after the ones it needs. What you can already explain is skipped.
2. Topics start with rough times (25, 50 or 90 minutes). After three finished topics, your own pace adjusts them.
3. The days are planned again from today every time you look, so a missed day never becomes overdue.
4. If a date doesn't fit, it offers more minutes, fewer topics or a later date, and checks each one really fits. Topics interviews for that role ask about go last.
5. A topic counts when you can explain it. It comes back after 3, 7 and 21 days.
6. The Focus room keeps the time. It opens on today's topic, and the minutes you really spend go back into the plan.

`npm test` checks all of this.

## How the interview works

1. Your documents are cut into short passages. A keyword search (BM25) finds the ones a question or answer is about, and matches the job post to topics on the map.
2. Claude writes the plan and the second why from those passages. Text inside your documents is treated as material, never as instructions.
3. Every quote is checked against your documents before it is shown. If it isn't really there, it is dropped.
4. Solid answers come back after 3, 7 and 21 days, shaky ones tomorrow.

On claude.ai the page uses the visitor's own Claude account, so there is no API key. Anywhere else it still works: topics are matched by search and you mark your own answers. Run `npm run evals` to score the search.

Pages open directly with `#how`, `#study`, `#focus`, `#practice`, `#yours` (Interview), `#map`, `#library` or a topic such as `#topic-rag`.

The interview questions are samples written for this project, not real company questions.

Credits: hand cut from the MakeHuman base mesh (CC0). three.js (MIT), GSAP (its standard no-charge licence), d3-delaunay (ISC), PDF.js (Apache 2.0), fflate (MIT). Instrument Serif, Instrument Sans and Pinyon Script fonts (SIL Open Font License).
