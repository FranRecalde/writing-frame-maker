# Framer

Open [Framer](http://127.0.0.1:4173) while the local server is running. On Windows, double-click **Start Writing Frame Maker.cmd** to restart it after a reboot. The launcher installs dependencies and builds the site on first use if needed. For development, use Node.js 22.12 or later and run `npm ci`, `npm run build` and `npm start` from this directory. The local server binds to loopback and defaults to port 4173.

## Using the app

1. **Choose the language you teach.** Select Spanish, French, German, or **Other**. For other languages, enter a language name and BCP-47 code. You may need to adjust these sentence builders manually. Load a Spanish, French or German sample, or paste target-language and English pairs separated by `=`, a tab, a comma, a spaced dash, or alternating lines. Use `=` or quoted CSV fields for phrases that contain commas.
2. **Build and edit the frame.** Columns show an editable English heading and a grammar label. Drop a card into a cell to move it, or drop it onto another card to review a join. You can also click the grip to choose a destination with the keyboard. Merge adjacent columns to combine their choices within each matching track. Each row is an independent sentence track. The local organiser uses phrase rules and the English translations, so review the column order and split incompatible chunks into tracks.
3. **Add key words.** Open **Key words** in a column and track to search your list, browse curated Spanish, French or German suggestions, or add your own pair. Your words are saved by language.
4. **Add pictures.** **Find pictures for all cards** fills empty picture slots and reports any cards without a match. Each picture has controls to try the next result, search by English keyword across sources, or upload a local image. The app searches the same sources as Pictorio: ARASAAC, Pixabay vectors, Wikimedia Commons, Openverse and Pixabay illustrations, in that order. A chosen Pixabay picture is saved with the card, because Pixabay links expire after about a day. Uploads are resized to 600 px and stored with the frame in this browser. The **Credits** panel links to the picture sources.
5. **Export PowerPoint.** Choose **Without images** for the original frames, translation, listening, reading and writing lesson. Choose **With images** to add pictures, choose a label language, and select picture activities. Recall exercises keep answers on the adjacent answer page. **Picture sentence** needs a labelled picture in each occupied column of one track. Export a 16:9 deck or an A4 portrait worksheet. Preview individual pages and use **Reshuffle** for a new sentence selection. Listening scripts appear in the speaker notes. Picture exports include credits and report pictures that could not be embedded.
6. **Present with sound.** Choose a voice and speed, optionally enable English playback, and use masks or hide individual columns. Click chunks or read a whole column. **Build a sentence** keeps selections on one track. **Listen and point** and **Dictation** hide the answer until you choose **Reveal**. Use Space to play or pause when the presentation has focus, R for a random sentence and Esc to close. Playback needs an installed voice for the language.

The frame, vocabulary input and sound preferences are saved on this device. Older Spanish frames and their ARASAAC images are migrated when opened.

## Optional Pixabay key

Put `PIXABAY_KEY` in a `.env` file next to `package.json`, then restart the server. Use `.env.example` as a template. It enables Pixabay vectors and illustrations. Pixabay is skipped when the key is unset or blank.

The local organiser, built-in key words and exports work without keys. ARASAAC, Wikimedia Commons and Openverse use public internet endpoints. The server keeps credentials out of the browser. Pictograms by Sergio Palao · ARASAAC · Government of Aragón · CC BY-NC-SA.

## Web version (Cloudflare)

`worker.mjs` and `wrangler.jsonc` host Framer as its own Worker, like the other MFL Workshop tools. The local server and the Worker share the picture service in `image-api.mjs`. To test the Worker on your computer, run `npm run preview:web`. It reads `PIXABAY_KEY` from `.env`.

To publish it for the first time:

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → choose this repo. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
2. Settings → Variables and Secrets → add `PIXABAY_KEY` as a **Secret**. Without it, Framer still finds pictures from the other sources.
3. Settings → Domains & Routes → add the custom domain `framer.themflworkshop.co.uk`.

The page loads the MFL Workshop cookie banner. Analytics only run for people who choose Accept, and page text is hidden in recordings.

## Verification

Run `npm test` for the language, image search, export and server checks. Run `npm run build` to refresh `dist/`, then `npm start` to serve it.
