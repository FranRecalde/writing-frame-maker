# Writing Frame Maker

Open [Writing Frame Maker](http://127.0.0.1:4173) while the local server is running. On Windows, double-click **Start Writing Frame Maker.cmd** to restart it after a reboot. The launcher installs dependencies and builds the site on first use if needed. For development, use Node.js 22.12 or later and run `npm ci`, `npm run build` and `npm start` from this directory. The local server binds to loopback and defaults to port 4173.

## Using the app

- Start with **Free time**, **Introductions**, or **Past holidays**, or paste your own Spanish–English pairs. Use `=`, a tab, a comma, or alternating Spanish and English lines. Prefer `=` for text that contains commas, or quote CSV fields containing commas.
- Edit phrases and column titles in place. Drag the grip or click it to move a card with the keyboard. Each extra row creates an independent sentence track. The tense selector filters the universal-phrase drawer.
- **Present** opens classroom view. Use each language’s masking menu independently, Auto fit for the whole grid, and the full-screen icon to hide browser chrome. Spanish audio depends on a Spanish voice in the browser or operating system.
- **Export PowerPoint** lets you select individual tasks, reshuffle the sentence sample, and download an editable 16:9 lesson. A standard full export is 60 slides. Larger grids use extra frame pages. Listening prompts have Spanish scripts in PowerPoint speaker notes. Reading activities include their reference letter.
- This browser saves the current builder and vocabulary input on this device. Exports work without Gemini. ARASAAC pictograms need internet access and are optional within the exported PowerPoint. Pictograms by Sergio Palao for [ARASAAC](https://arasaac.org/terms-of-use), Government of Aragón, CC BY-NC-SA.

## Optional Gemini categorisation

1. Get a Gemini API key from Google AI Studio.
2. Copy `.env.example` to `.env` in this folder. Set `GEMINI_API_KEY`. If needed, set `GEMINI_MODEL` to a structured-output Gemini model available to your Google project.
3. Restart the local server and reload the page. **Gemini connected** indicates that a key is configured. **Build sentence frame** sends the list and tense to Gemini for the initial layout. Editing, activities and exports run locally.

If Gemini fails, the local organiser uses common Spanish phrase patterns. Review the suggested columns and move incompatible alternatives into separate tracks before presenting. Small grids may yield fewer distinct sentences and choices. The app uses existing grid vocabulary for distractors.

## Verification

Run `npm test` for parsing, masks, track isolation, reproducible reshuffles, and the 60-slide lesson structure. Run `npm run build` after source changes to refresh the local deployment.

The Windows prototype was checked in Chrome and desktop PowerPoint. The browser downloaded a 60-slide PowerPoint with live pictograms, adjacent answer slides, and six teacher scripts. The Spanish speech request was verified in the browser. Actual audio output depends on the installed voice.
